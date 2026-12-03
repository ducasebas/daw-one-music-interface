import test from 'node:test';
import assert from 'node:assert/strict';
import {VolumeSteps,volumeChordMs} from '../src/volume-steps.js';

function fixture(t,patch={}){
  t.mock.timers.enable({apis:['setTimeout','setInterval']});
  const steps=new VolumeSteps(),values=[],mutes=[],holding=[];
  const options={value:32,scope:'local-output',limit:100,cap:60,disabled:false,muteBusy:false,onValue:v=>{values.push(v);options.value=v;},onMute:()=>mutes.push(true),onHolding:v=>holding.push(v),...patch};
  steps.configure(options);t.after(()=>steps.dispose());
  return {steps,values,mutes,holding,options,tick:ms=>t.mock.timers.tick(ms)};
}
for(const deltas of [[-5,5],[5,-5]])test(`holding ${deltas.join(' / ')} mutes once without changing loudness`,t=>{
  const f=fixture(t);f.steps.down(1,deltas[0]);f.tick(80);f.steps.down(2,deltas[1]);
  f.tick(volumeChordMs-1);assert.deepEqual(f.mutes,[]);assert.deepEqual(f.values,[]);
  f.tick(1);f.tick(3000);assert.deepEqual(f.mutes,[true]);assert.deepEqual(f.values,[]);
  f.steps.up(1);f.tick(1000);f.steps.up(2);assert.deepEqual(f.values,[]);
});
test('a short chord or cancelled finger never turns into a volume step',t=>{
  const f=fixture(t);f.steps.down(1,5);f.steps.down(2,-5);f.tick(300);f.steps.up(2,true);f.tick(1000);f.steps.up(1);
  assert.deepEqual(f.mutes,[]);assert.deepEqual(f.values,[]);
});
test('a single tap steps once, a held plus stops at the drag safety level',t=>{
  const f=fixture(t,{value:55});f.steps.down(1,-5);f.tick(50);f.steps.up(1);assert.deepEqual(f.values,[50]);
  f.steps.down(2,5);f.tick(120);f.tick(450);for(let i=0;i<5;i++)f.tick(160);f.steps.up(2);
  assert.deepEqual(f.values,[50,55,60]);assert.deepEqual(f.mutes,[]);
  f.steps.down(3,5);f.steps.up(3);assert.equal(f.values.at(-1),65,'one deliberate tap may go above the drag cap');
});
test('joining an already held plus cancels repeats and requires both fingers to lift',t=>{
  const f=fixture(t);f.steps.down(1,5);f.tick(120);assert.deepEqual(f.values,[37]);
  f.steps.down(2,-5);f.tick(volumeChordMs);f.steps.up(2);f.tick(2000);f.steps.up(1);
  assert.deepEqual(f.values,[37]);assert.deepEqual(f.mutes,[true]);
});
test('source changes, disabled input and an unavailable mute cancel a pending chord',t=>{
  const f=fixture(t);f.steps.down(1,5);f.steps.down(2,-5);f.options.scope='new-source';f.tick(1000);f.steps.cancel();
  f.options.disabled=true;assert.equal(f.steps.down(3,5),false);
  f.options.disabled=false;f.options.muteBusy=true;f.steps.down(4,-5);f.steps.down(5,5);f.tick(1000);f.steps.up(4);f.steps.up(5);
  assert.deepEqual(f.values,[]);assert.deepEqual(f.mutes,[]);
});
test('a remote mute while both buttons are held cannot be undone by the old gesture',t=>{
 const f=fixture(t,{muted:false});f.steps.down(1,-5);f.steps.down(2,5);f.tick(400);f.options.muted=true;f.tick(volumeChordMs);f.steps.up(1);f.steps.up(2);
 assert.deepEqual(f.mutes,[]);assert.deepEqual(f.values,[]);
});
test('legacy single-pointer controls retain immediate feedback and reject a second pointer',t=>{
  const f=fixture(t,{onMute:null});assert.equal(f.steps.down(1,-5),true);assert.deepEqual(f.values,[27]);
  assert.equal(f.steps.down(2,5),false);f.steps.up(1);assert.deepEqual(f.mutes,[]);
});
