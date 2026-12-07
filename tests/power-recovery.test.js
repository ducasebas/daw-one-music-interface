import test from 'node:test';
import assert from 'node:assert/strict';
import {powerMonitoring,assertPdRequestIdle} from '../deploy/manager/power-telemetry.mjs';
import {prepareMeasurement} from '../server/measurement-prepare.js';
import {localOutputIdle} from '../deploy/ota/policy.mjs';
import * as maintenance from '../deploy/ota/maintenance.mjs';

// Device readback: the server responds, but the power guard keeps its own player absent.
const disconnected=()=>({mode:'music-assistant',musicAssistant:{connected:false,errorCode:'player-missing'},device:{mode:'ready',amplifierEnabled:false,faults:[]},playback:{connected:false,playing:false},activity:{localPlayback:null,localIndependent:false}});
const settings={ina228:true,husb238:true,currentPathVerified:true,voltageSenseVerified:true,startup100W:false,startup20V:false,startupMaximum20V:false};
const request={confirmed:true,amps:3,cable5AVerified:false,startup:false};
const discovered={status:'discovered',requestId:'a'.repeat(32),observedAt:10000,sourceCapabilitiesQueried:true,pd:{status:'active',source:'HUSB238',responseCode:1,volts:15,amps:3,profiles:[{volts:20,amps:3,watts:60}]}};
const verified={status:'ready',phase:'ready',qualified:true,cable5AVerified:false,source:'HUSB238',volts:20,amps:3,watts:60,observedAt:10000,requestId:'a'.repeat(32),strategy:'maximum20v',sourceCapabilitiesQueried:true};
function fixture({state=disconnected(),hardwareIdle=true,result=discovered}={}){
 const calls=[],writes=[],files=new Map([['/etc/daw-one-power/settings.json',structuredClone(settings)],['/var/lib/daw-one-power/qualification.json',{status:'error',phase:'failed',qualified:false}]]);
 const api=powerMonitoring({exists:()=>true,read:(p,f)=>files.get(p)??f,write:(p,v)=>{writes.push([p,v]);files.set(p,structuredClone(v));},context:async()=>state,hardwareIdle:()=>hardwareIdle,now:()=>10000,id:()=> 'a'.repeat(32),run:async(program,args)=>{calls.push([program,args]);if(args[0]==='start'){files.set('/run/daw-one-pd/result.json',result);if(result.qualified)files.set('/var/lib/daw-one-power/qualification.json',result);}}});
 return {api,calls,writes,files};
}
test('power recovery accepts a missing MA player only with physical silence proof',()=>{
 assert.doesNotThrow(()=>assertPdRequestIdle(disconnected(),true));
 assert.throws(()=>assertPdRequestIdle(disconnected(),false));
});
test('offline source discovery needs no MA/group command and creates only a discovery request',async()=>{
 const f=fixture(),value=await f.api.discover();
 assert.equal(value.sourceCapabilitiesQueried,true);assert.equal(value.discoveredPd.volts,15);
 assert.deepEqual(f.writes,[['/run/daw-one-pd/request.json',{id:'a'.repeat(32),operation:'discover',expiresAt:30000}]]);
 assert.deepEqual(f.calls,[['/usr/bin/systemctl',['start','daw-one-pd-request.service']]]);
 assert.deepEqual(f.files.get('/etc/daw-one-power/settings.json'),settings);
});
test('an offline confirmed exact offer still needs fresh hardware proof and never reenables startup on its own',async()=>{
 const f=fixture({result:verified});const value=await f.api.requestMaximum20V(request);
 assert.deepEqual(value.pd,{volts:20,amps:3,watts:60,verified:true});
 assert.equal(f.calls.filter(([,a])=>a[0]==='start').length,1);
 assert.deepEqual(f.files.get('/etc/daw-one-power/settings.json'),settings);
 assert.deepEqual(f.writes[0],[ '/run/daw-one-pd/request.json',{id:'a'.repeat(32),confirmed:true,cable5AVerified:false,expiresAt:30000,amps:3,strategy:'maximum20v'}]);
});
test('offline power recovery refuses live audio, unavailable proof, device faults and other device work before any request',async()=>{
 const cases=[{hardwareIdle:false},...[
 s=>s.activity.localPlayback=true,s=>s.activity.bluetoothActive=true,s=>s.activity.spotifyActive=true,s=>s.activity.roomMeasurement=true,s=>s.activity.syncCalibration=true,s=>s.activity.roomControl=true,s=>s.device.faults=['thermal'],s=>s.device.amplifierEnabled=true,s=>s.device.mode='updating',s=>s.sources={software:{busy:true}},
 ].map(change=>{const state=disconnected();change(state);return {state};})];
 for(const options of cases){const f=fixture(options);await assert.rejects(f.api.discover());await assert.rejects(f.api.requestMaximum20V(request));assert.equal(f.calls.length,0);assert.equal(f.writes.length,0);}
});
test('offline power preparation avoids MA entirely; audible measurements retain their connected-player gate',async()=>{
 const calls=[];const deps={music:{status:'disconnected'},runtime:{playback:{playing:false}},syncRunning:()=>false,bluetooth:()=>({active:false}),manage:async(...a)=>calls.push(a),multiroom:{status:()=>assert.fail('No offline MA/group read'),act:()=>assert.fail('No offline MA/group command')},hardwareIdle:()=>true};
 assert.deepEqual(await prepareMeasurement({...deps,purpose:'power'}),[]);assert.deepEqual(calls,[]);
 await assert.rejects(prepareMeasurement({...deps,purpose:'measuring'}));
 await assert.rejects(prepareMeasurement({...deps,purpose:'power',hardwareIdle:()=>false}));
 await assert.rejects(prepareMeasurement({...deps,purpose:'power',syncRunning:()=>true}));
 await assert.rejects(prepareMeasurement({...deps,purpose:'power',bluetooth:()=>({active:true})}));
 assert.deepEqual(calls,[]);
});
test('silence proof covers every ALSA playback subdevice, including the eight Pi headphone endpoints',()=>{
 const files={'/proc/asound/pcm':'00-00: Headphones : Headphones : playback 8\n01-00: Louder : Louder : playback 1\n','/proc/asound/card1/pcm0p/sub0/status':'closed\n'};
 for(let sub=0;sub<8;sub++)files[`/proc/asound/card0/pcm0p/sub${sub}/status`]='closed\n';
 const read=path=>{if(!(path in files))throw Error('Missing endpoint');return files[path];};
 assert.equal(localOutputIdle(read),true);
 files['/proc/asound/card0/pcm0p/sub4/status']='state: RUNNING\n';assert.equal(localOutputIdle(read),false);
 delete files['/proc/asound/card0/pcm0p/sub4/status'];assert.equal(localOutputIdle(read),false);
});
test('a new real installation hides historical failure copy without clearing the private failure record',()=>{
 const previous={schema:1,step:'failed',status:'failed',failedStep:'checking',release:'old'},copy=structuredClone(previous);
 assert.equal(typeof maintenance.progressMaintenance,'function');
 assert.deepEqual(maintenance.progressMaintenance(previous,{phase:'checking',release:'new',started:false}),previous);
 for(const phase of ['downloading','verifying','preparing','installing','restarting','checking-health','rolling-back','installed','rolled-back'])assert.equal(maintenance.progressMaintenance(previous,{phase,release:'new',started:true}),null);
 assert.deepEqual(maintenance.progressMaintenance(previous,{phase:'error',release:'new',started:true}),previous);
 assert.deepEqual(previous,copy);
});
test('current maintenance work and a new failed attempt remain visible',()=>{
 assert.equal(typeof maintenance.progressMaintenance,'function');
 const current={step:'network',status:'running',release:'new'},failed={step:'failed',failedStep:'display',status:'failed',release:'new'};
 assert.deepEqual(maintenance.progressMaintenance(current,{phase:'installing',release:'new',started:true}),current);
 assert.deepEqual(maintenance.progressMaintenance(failed,{phase:'error',release:'new',started:true}),failed);
});
