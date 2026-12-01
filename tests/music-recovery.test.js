import test from 'node:test';
import assert from 'node:assert/strict';
import {LocalPauseStore,MusicRecovery,restoreAfterBoot} from '../server/music-recovery.js';
import {mkdtempSync,readFileSync,writeFileSync,statSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('local pause survives a same-boot app restart and an explicit resume clears it without storing gains',t=>{
 const directory=mkdtempSync(join(tmpdir(),'tunebox-local-pause-'));t.after(()=>rmSync(directory,{recursive:true,force:true}));
 const store=()=>new LocalPauseStore({directory,currentBoot:'boot-one'});
 assert.equal(store().value,false);assert.equal(store().save(true),true);assert.equal(store().value,true);
 assert.equal(new LocalPauseStore({directory,currentBoot:'boot-two'}).value,false);
 const path=join(directory,'local-pause.json');assert.equal(statSync(path).mode&0o777,0o600);assert.deepEqual(Object.keys(JSON.parse(readFileSync(path))).sort(),['bootId','schema','standby']);
 assert.equal(store().save(false),true);assert.equal(store().value,false);
});
test('damaged, unbound or unpersistable local pause state never claims a restored pause',t=>{
 const directory=mkdtempSync(join(tmpdir(),'tunebox-local-pause-'));t.after(()=>rmSync(directory,{recursive:true,force:true}));
 writeFileSync(join(directory,'local-pause.json'),'{broken');assert.equal(new LocalPauseStore({directory,currentBoot:'boot'}).value,false);
 assert.equal(new LocalPauseStore({directory,currentBoot:null}).save(true),false);
 const store=new LocalPauseStore({directory,currentBoot:'boot',write:()=>{throw Error('read only');}});assert.equal(store.save(true),false);assert.equal(store.value,false);
});

function fixture(){
 const state={configured:true,status:'connected',failed:false,standby:false,automatic:false,blocked:false},calls=[];
 let reject=false,release=null;
 const recovery=new MusicRecovery({context:()=>state,pause:async({automatic}={})=>{calls.push('local-standby');if(release)await release;if(reject)throw Error('private device detail');state.standby=true;state.automatic=automatic===true;},
  resume:async()=>{calls.push('resume');state.standby=false;state.automatic=false;}});
 return {state,calls,recovery,fail:()=>reject=true,wait:promise=>release=promise,flush:async()=>{if(recovery.pending)await recovery.pending.catch(()=>{});}};
}
test('losing Music Assistant pauses the local amplifier exactly once without a room or queue command',async()=>{
 const f=fixture();f.recovery.update();assert.deepEqual(f.calls,[]);
 Object.assign(f.state,{status:'connecting'});f.recovery.update();assert.deepEqual(f.calls,[]);
 Object.assign(f.state,{status:'disconnected',failed:true});f.recovery.update();assert.equal(f.recovery.status().phase,'pausing');await f.flush();
 assert.equal(f.state.standby,true);assert.deepEqual(f.calls,['local-standby']);assert.equal(f.recovery.status().phase,'paused');
 for(let i=0;i<15;i++){f.state.status=i%2?'connecting':'disconnected';f.recovery.update();}await f.flush();assert.equal(f.calls.length,1);
});
test('a failed initial connection also pauses the own amplifier, while an unconfigured source never does',async()=>{
 const f=fixture();Object.assign(f.state,{status:'disconnected',failed:false});f.recovery.update();assert.equal(f.calls.length,0);
 f.state.failed=true;f.recovery.update();await f.flush();assert.equal(f.calls.length,1);
 const g=fixture();Object.assign(g.state,{configured:false,status:'disconnected',failed:true});g.recovery.update();assert.equal(g.calls.length,0);
});
test('3.21.1: an automatic pause is lifted once Music Assistant is back, and a later outage pauses again',async()=>{
 const f=fixture();Object.assign(f.state,{status:'disconnected',failed:true});f.recovery.update();await f.flush();
 assert.equal(f.state.automatic,true);
 f.state.status='connecting';f.recovery.update();assert.equal(f.state.standby,true,'not before the connection is back');
 f.state.status='connected';f.recovery.update();await f.recovery.resuming;assert.equal(f.state.standby,false);assert.deepEqual(f.calls,['local-standby','resume']);assert.equal(f.recovery.status().phase,'idle');
 f.recovery.update();assert.equal(f.calls.length,2,'nothing more once resumed');
 f.state.status='disconnected';f.recovery.update();await f.flush();assert.equal(f.calls.length,3);assert.equal(f.state.standby,true);
});
test('3.21.1: a pause the owner made is never lifted automatically, nor while a playback fault or a blocked source remains',async()=>{
 const f=fixture();Object.assign(f.state,{status:'disconnected',failed:true});await f.recovery.pause();assert.equal(f.state.automatic,false);
 f.state.status='connected';f.recovery.update();assert.equal(f.recovery.resuming,null);assert.equal(f.state.standby,true);assert.deepEqual(f.calls,['local-standby']);
 const g=fixture();Object.assign(g.state,{status:'disconnected',failed:true});g.recovery.update();await g.flush();
 Object.assign(g.state,{status:'connected',playbackFailed:true});g.recovery.update();assert.equal(g.state.standby,true);
 Object.assign(g.state,{playbackFailed:false,blocked:true});g.recovery.update();assert.equal(g.state.standby,true);
 g.state.blocked=false;g.recovery.update();await g.recovery.resuming;assert.equal(g.state.standby,false);
});
test('3.21.1: a failed automatic resume keeps the pause and retries later, not on every update',async()=>{
 let now=0,fails=1;const state={configured:true,status:'disconnected',failed:true,standby:false,automatic:false,blocked:false},calls=[];
 const recovery=new MusicRecovery({context:()=>state,now:()=>now,retryMs:30000,pause:async({automatic})=>{state.standby=true;state.automatic=automatic;},resume:async()=>{calls.push('resume');if(fails-->0)throw Error('busy');state.standby=false;}});
 recovery.update();await recovery.pending;state.status='connected';
 recovery.update();await recovery.resuming;assert.equal(state.standby,true);assert.equal(recovery.status().phase,'paused');
 for(let i=0;i<10;i++)recovery.update();assert.equal(calls.length,1);
 now=30001;recovery.update();await recovery.resuming;assert.equal(state.standby,false);assert.equal(calls.length,2);
});
test('3.21.1: the automatic flag survives a same-boot restart and is cleared by any other save',t=>{
 const directory=mkdtempSync(join(tmpdir(),'tunebox-local-pause-'));t.after(()=>rmSync(directory,{recursive:true,force:true}));
 const store=()=>new LocalPauseStore({directory,currentBoot:'boot-one'});
 store().save(true,{automatic:true});assert.equal(store().automatic,true);assert.equal(store().value,true);
 store().save(true);assert.equal(store().automatic,false);
 store().save(false,{automatic:true});assert.equal(store().automatic,false);
 store().save(true,{automatic:true});assert.equal(new LocalPauseStore({directory,currentBoot:'boot-two'}).automatic,false);
});
test('Bluetooth, measurements and other blocked audio sources stay untouched and can be reevaluated later',async()=>{
 const f=fixture();Object.assign(f.state,{status:'disconnected',failed:true,blocked:true});f.recovery.update();assert.equal(f.recovery.status().phase,'unaffected');assert.equal(f.calls.length,0);
 f.state.blocked=false;f.recovery.update();await f.flush();assert.equal(f.calls.length,1);
 const g=fixture();Object.assign(g.state,{status:'disconnected',failed:true,standby:true});g.recovery.update();assert.equal(g.calls.length,0);assert.equal(g.recovery.status().phase,'paused');
});
test('simultaneous requests share a local pause, including recovery during the pending hardware action',async()=>{
 const f=fixture();let resolve;f.wait(new Promise(r=>resolve=r));Object.assign(f.state,{status:'disconnected',failed:true});f.recovery.update();
 const pending=f.recovery.pending;assert.equal(f.recovery.pause(),pending);f.recovery.update();await new Promise(r=>setImmediate(r));assert.equal(f.calls.length,1);
 f.state.status='connected';f.recovery.update();resolve();await pending;assert.equal(f.state.standby,true);assert.equal(f.calls.length,1);
});
test('a failed local pause is visible, never claims silence, and requires explicit retry',async()=>{
 const f=fixture();f.fail();Object.assign(f.state,{status:'disconnected',failed:true});f.recovery.update();await f.flush();
 assert.equal(f.recovery.status().phase,'failed');assert.equal(f.state.standby,false);assert.equal(JSON.stringify(f.recovery.status()).includes('private device detail'),false);
 for(let i=0;i<15;i++)f.recovery.update();await f.flush();assert.equal(f.calls.length,1);
 await assert.rejects(f.recovery.pause(),/Automatic local pause failed/);assert.equal(f.calls.length,2);
});
test('stopping the backend and connected or blocked sources refuse new pause requests',async()=>{
 const f=fixture();await assert.rejects(f.recovery.pause());f.recovery.close();Object.assign(f.state,{status:'disconnected',failed:true});f.recovery.update();await assert.rejects(f.recovery.pause());assert.equal(f.calls.length,0);
});

test('a new boot restores a local pause and lowered volume left by the previous boot, once',async t=>{
 const directory=mkdtempSync(join(tmpdir(),'tunebox-local-pause-'));t.after(()=>rmSync(directory,{recursive:true,force:true}));
 assert.equal(new LocalPauseStore({directory,currentBoot:'boot-one'}).save(true),true);
 const calls=[],manage=async r=>{calls.push(r.command+':'+JSON.stringify(r.args));return {};};
 const same=new LocalPauseStore({directory,currentBoot:'boot-one'});assert.equal(same.freshBoot,false);
 assert.equal(await restoreAfterBoot({store:same,manage}),false);assert.deepEqual(calls,[]);
 const fresh=new LocalPauseStore({directory,currentBoot:'boot-two'});assert.equal(fresh.freshBoot,true);assert.equal(fresh.value,false);
 assert.equal(await restoreAfterBoot({store:fresh,manage}),true);
 assert.deepEqual(calls,['local-standby:{"enabled":false}','local-volume:{"step":0}']);
 assert.equal(new LocalPauseStore({directory,currentBoot:'boot-two'}).freshBoot,false);
});
test('boot restore retries a busy manager, never undoes a pause made this boot and stops on unsupported hardware',async t=>{
 const directory=mkdtempSync(join(tmpdir(),'tunebox-local-pause-'));t.after(()=>rmSync(directory,{recursive:true,force:true}));
 let failures=2;const calls=[];
 const flaky=async r=>{calls.push(r.command);if(failures-->0)throw Error('manager starting');return {};};
 assert.equal(await restoreAfterBoot({store:new LocalPauseStore({directory,currentBoot:'b1'}),manage:flaky,wait:async()=>{}}),true);
 assert.deepEqual(calls,['local-standby','local-standby','local-standby','local-volume']);
 const never=async()=>{throw Error('should not run');};
 assert.equal(await restoreAfterBoot({store:new LocalPauseStore({directory,currentBoot:'b2'}),manage:never,paused:()=>true}),false);
 const store=new LocalPauseStore({directory,currentBoot:'b3'});
 assert.equal(await restoreAfterBoot({store,manage:async()=>{throw Error('Local amplifier standby is unavailable; use screen rest');},wait:async()=>{throw Error('no wait');}}),false);
 assert.equal(new LocalPauseStore({directory,currentBoot:'b3'}).freshBoot,false);
});
