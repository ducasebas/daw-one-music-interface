import test from 'node:test';
import {ampPercent} from '../shared/volume-curve.js';
import assert from 'node:assert/strict';
import {outputVolumeController,outputRaw} from '../deploy/manager/output-volume.mjs';
import {OutputVolume} from '../server/output-volume.js';
import {validateRequest} from '../shared/device-manager.js';
import {settings} from '../shared/settings.js';
import {DeviceRuntime} from '../shared/runtime.js';

function fixture(value=60,options={}){
 let raw=options.initialRaw??outputRaw(value),now=0;const writes=[],files=new Map();
 const controller=outputVolumeController({path:'/master',read:()=>files.get('master'),write:(_p,v)=>files.set('master',structuredClone(v)),clock:()=>now,sleep:async ms=>{now+=ms;},limit:async()=>100,run:async(_p,args)=>{
  if(args.includes('cget'))return `numid=1,iface=MIXER,name='Digital Volume'\n ; type=INTEGER,access=rw---R--,values=1,min=0,max=127,step=0\n : values=${raw}\n`;
  assert.equal(args.at(-2),'name=Digital Volume');raw=Number(args.at(-1));writes.push(raw);return '';
 },...options});
 return {controller,writes,files,raw:()=>raw,time:()=>now};
}
test('user mute fades only the local master to 2%, reports the moving slider target and remembers the previous volume',async()=>{
 const f=fixture();await f.controller.set({value:60});const value=await f.controller.set({muted:true,muteLevel:2});
 assert.equal(value.value,2);assert.equal(value.muted,true);assert.equal(value.restoreValue,60);assert.equal(f.raw(),outputRaw(2));
 assert.ok(f.writes.length>1&&f.writes.length<=16);assert.ok(f.writes.every((v,i)=>!i||v<=f.writes[i-1]));assert.ok(f.time()>0&&f.time()<=450);
 const restored=await f.controller.set({muted:false});assert.equal(restored.value,60);assert.equal(restored.muted,false);
});
test('configured user attenuation never raises an already quieter level and preserves one-percent values across mute',async()=>{
 for(const [initial,target] of [[1,2],[13,2],[7,10]]){
  const f=fixture(initial);await f.controller.set({value:initial});f.writes.length=0;
  const result=await f.controller.set({muted:true,muteLevel:target});assert.equal(result.value,Math.min(initial,target));assert.ok(f.writes.every(v=>v<=outputRaw(initial)));
  assert.equal((await f.controller.set({muted:false})).value,initial);
 }
});
test('attenuating an externally overdriven master never writes above the verified unity value 103',async()=>{
 const f=fixture(100,{initialRaw:127});await f.controller.set({muted:true,muteLevel:2});
 assert.ok(f.writes.every(raw=>raw<=103));assert.equal(f.raw(),outputRaw(2));
});
test('new volume input and safety mute interrupt an in-flight user fade before any further fade write',async()=>{
 for(const next of [{value:9,muted:false},{value:5,muted:true}]){
  let release,paused=false;const f=fixture(60,{sleep:async()=>{if(!paused){paused=true;await new Promise(r=>release=r);}}});
  const fade=f.controller.set({muted:true,muteLevel:2});while(!release)await new Promise(r=>setImmediate(r));
  const before=f.writes.length,command=f.controller.set(next);release();await Promise.all([fade,command]);
  assert.equal(f.writes.length,before+1);assert.equal(f.raw(),next.muted?0:outputRaw(9));
  assert.equal((await f.controller.get()).muted,!!next.muted);
 }
});
test('a volume event for an old manager cannot interrupt a valid attenuation fade',async()=>{
 let release,paused=false;const f=fixture(60,{sleep:async()=>{if(!paused){paused=true;await new Promise(r=>release=r);}}});
 const fade=f.controller.set({muted:true,muteLevel:2});while(!release)await new Promise(r=>setImmediate(r));
 await assert.rejects(f.controller.set({value:50,sessionId:'old'}),/restarted/);release();await fade;
 assert.equal(f.raw(),outputRaw(2));assert.equal((await f.controller.get()).muted,true);
});
test('safety mute is immediate zero even after user attenuation; startup keeps the verified saved attenuation',async()=>{
 const f=fixture();await f.controller.set({value:60});await f.controller.set({muted:true,muteLevel:2});
 const restored=await f.controller.restore();assert.equal(restored.value,2);assert.equal(restored.muted,true);
 const before=f.writes.length,time=f.time();const result=await f.controller.set({value:5,muted:true});
 assert.equal(f.raw(),0);assert.equal(result.value,5);assert.equal(f.writes.length,before+1);assert.equal(f.time(),time);
 assert.equal(f.files.get('master').muteLevel,undefined);
});
test('a new manager instance retains user attenuation and bounds the remembered unmute level by the new ceiling',async()=>{
 const before=fixture();await before.controller.set({value:60});await before.controller.set({muted:true,muteLevel:2});
 const after=fixture(2,{read:()=>before.files.get('master'),limit:async()=>40});
 const status=await after.controller.restore();assert.equal(status.value,2);assert.equal(status.muted,true);assert.equal(status.restoreValue,40);
 assert.equal((await after.controller.set({muted:false})).value,40);
});
test('new user mute parameters are bounded and cannot be used to set arbitrary volume',()=>{
 for(const muteLevel of [0,2,10])assert.doesNotThrow(()=>validateRequest({command:'output-volume',args:{muted:true,muteLevel}}));
 for(const args of [{muteLevel:2},{muted:false,muteLevel:2},{muted:true,muteLevel:11},{muted:true,muteLevel:-1},{muted:true,muteLevel:2.5},{muted:true,muteLevel:'2'},{muted:true,value:100,muteLevel:2}])assert.throws(()=>validateRequest({command:'output-volume',args}));
 assert.equal(settings({}).muteVolume,2);assert.equal(settings({muteVolume:0}).muteVolume,0);assert.equal(settings({muteVolume:7}).muteVolume,7);assert.equal(settings({muteVolume:11}).muteVolume,2);
});
test('the backend uses the configured local attenuation and a volume gesture explicitly unmutes without any MA call',async()=>{
 const f=fixture(),calls=[];const output=new OutputVolume({directory:'/state',read:()=>({}),write:()=>{},music:{get status(){throw Error('Never consult MA for volume');}},manage:async({command,args})=>{calls.push({command,args});return command==='output-level'?f.controller.get():f.controller.set(args);}});
 await output.refresh();await output.control({type:'mute',value:true},{muteLevel:7});assert.equal(output.status().value,ampPercent(7));assert.equal(output.status().muted,true);
 await output.control({type:'volume',value:8});assert.equal(output.status().muted,false);assert.equal(output.status().value,8);assert.equal(calls.at(-1).args.muted,false);
});
test('a late mute reply from the previous manager cannot replace a newly verified amplifier session',async()=>{
 const first={supported:true,sessionId:'11111111-2222-4333-8444-555555555555',value:20,muted:false,softMuteSupported:true};
 const second={...first,sessionId:'22222222-3333-4444-8555-666666666666',value:9};let current=first,release;
 const output=new OutputVolume({directory:'/state',read:()=>({}),write:()=>{},manage:async({command})=>command==='output-level'?current:new Promise(r=>release=r)});
 await output.refresh();const pending=output.control({type:'mute',value:true});while(!release)await new Promise(r=>setImmediate(r));
 current=second;await output.refresh();release({...first,value:2,muted:true});await pending;
 assert.equal(output.status().sessionId,second.sessionId);assert.equal(output.status().value,ampPercent(9));assert.equal(output.status().muted,false);
});
test('the simulator follows user attenuation and fresh volume input clears it',()=>{
 const runtime=new DeviceRuntime();runtime.dispatch({type:'volume',value:32});runtime.dispatch({type:'mute',value:true,muteLevel:2});
 assert.equal(runtime.audio.volume,2);assert.equal(runtime.audio.restoreVolume,32);
 runtime.dispatch({type:'volume',value:3});assert.equal(runtime.audio.muted,false);assert.equal(runtime.audio.volume,3);assert.equal(runtime.audio.restoreVolume,undefined);
});
