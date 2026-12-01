import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AmpLevelGuard,firstLevelDb} from '../server/amp-level.js';

function device(left=-9,right=-9){
 const state={supported:true,controls:[{id:5,name:'Channel Left Gain',value:left,min:-110,max:0},{id:6,name:'Channel Right Gain',value:right,min:-110,max:0},{id:7,name:'Equalizer',value:0,min:0,max:1}]},calls=[];
 const manage=async r=>{calls.push(r);if(r.command==='dsp')return structuredClone(state);if(r.command==='dsp-set'){for(const c of r.args.controls){const x=state.controls.find(v=>v.id===c.id);if(c.value>0||c.value<x.min)throw Error('Unsupported DSP control or range');x.value=c.value;}return {ok:true};}throw Error('unexpected '+r.command);};
 return {state,calls,manage,set:(l,r)=>{state.controls[0].value=l;state.controls[1].value=r;}};
}
const dir=t=>{const d=mkdtempSync(join(tmpdir(),'tunebox-amp-'));t.after(()=>rmSync(d,{recursive:true,force:true}));return d;};

test('3.21.2: silent gains without a pause go back to the remembered level, never louder',async t=>{
 const directory=dir(t),d=device(-9,-12),guard=new AmpLevelGuard({directory,manage:d.manage});
 assert.equal(await guard.ensure(),'audible');
 assert.deepEqual(JSON.parse(readFileSync(join(directory,'amp-level.json'),'utf8')).gains.map(g=>g.value),[-9,-12]);
 d.set(-110,-110);
 const again=new AmpLevelGuard({directory,manage:d.manage});// a restart keeps the memory
 assert.equal(await again.ensure(),'restored');
 assert.deepEqual(d.state.controls.slice(0,2).map(c=>c.value),[-9,-12]);
 const set=d.calls.find(c=>c.command==='dsp-set');assert.deepEqual(set.args.controls,[{id:5,value:-9},{id:6,value:-12}]);
 assert.ok(d.calls.every(c=>['dsp','dsp-set'].includes(c.command)),'only the amplifier, never Music Assistant or rooms');
});
test('3.21.2: a new device without a memory gets TuneBox\'s standard level (0 dB), not less',async t=>{
 const d=device(-110,-110),guard=new AmpLevelGuard({directory:dir(t),manage:d.manage});
 assert.equal(await guard.ensure(),'restored-first-level');
 assert.deepEqual(d.state.controls.slice(0,2).map(c=>c.value),[firstLevelDb,firstLevelDb]);
 assert.equal(firstLevelDb,0);
});
test('3.21.2: a pause, a lowered local volume, a blocked source or one audible channel are left alone',async t=>{
 for(const [options,blocked] of [[{paused:true},false],[{lowered:true},false],[{},true]]){
  const d=device(-110,-110),guard=new AmpLevelGuard({directory:dir(t),manage:d.manage,blocked:()=>blocked});
  assert.equal(await guard.ensure(options),'skipped');assert.equal(d.calls.length,0);
 }
 const d=device(-110,-20),guard=new AmpLevelGuard({directory:dir(t),manage:d.manage});
 assert.equal(await guard.ensure(),'audible');assert.equal(d.calls.some(c=>c.command==='dsp-set'),false);
});
test('3.21.2: an unsupported amplifier, a failing manager or a damaged memory never claim a restore',async t=>{
 const unsupported=new AmpLevelGuard({directory:dir(t),manage:async()=>({supported:false,controls:[]})});
 assert.equal(await unsupported.ensure(),'unavailable');
 const offline=new AmpLevelGuard({directory:dir(t),manage:async()=>{throw Error('manager unavailable');}});
 assert.equal(await offline.ensure(),'unavailable');
 const d=device(-110,-110);const refuse=async r=>{if(r.command==='dsp-set')throw Error('Exit standby before changing DSP');return d.manage(r);};
 assert.equal(await new AmpLevelGuard({directory:dir(t),manage:refuse}).ensure(),'failed');
 const damaged=new AmpLevelGuard({directory:dir(t),manage:d.manage,read:()=>({schema:1,gains:[{id:5,name:'Something',value:30}]})});
 assert.equal(damaged.remembered,null);assert.equal(await damaged.ensure(),'restored-first-level');
});
test('3.21.2: remember never stores silent gains, and parallel calls share one run',async t=>{
 const directory=dir(t),d=device(-110,-110),guard=new AmpLevelGuard({directory,manage:d.manage});
 assert.equal(await guard.remember(),false);assert.equal(guard.remembered,null);
 d.set(-110,-110);const [a,b]=[guard.ensure(),guard.ensure()];assert.equal(a,b);await a;
 assert.equal(d.calls.filter(c=>c.command==='dsp-set').length,1);
});
