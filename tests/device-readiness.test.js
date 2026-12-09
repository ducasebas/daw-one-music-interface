import test from 'node:test';
import assert from 'node:assert/strict';
import {DevicePreparation,prepareLocalPlayback,waitForDim} from '../server/device-preparation.js';
import {MultiroomService} from '../server/multiroom.js';
import {VolumeLane} from '../src/volume-lane.js';
import {bindPlaybackEvent,controlTarget,requireControlTarget} from '../shared/control-target.js';
import {updateElapsed} from '../server/update-timing.js';
import {updateTiming,formatDuration} from '../shared/update-expectation.js';

test('preparation waits for real work, a painted fade and minimum readable steps before handoff',async()=>{
 let now=0,job;const changes=[];
 job=new DevicePreparation({now:()=>now,sleep:async ms=>now+=ms,changed:()=>{changes.push(job.status());if(job.value?.step==='dimming')job.acknowledge(job.value.id);}});
 const result=await job.run('install',async task=>{
  await task.stage('audio',async()=>{now+=2000;});await task.stage('queue');await task.dim();assert.equal(task.handoff,true);return {queued:true};
 });
 assert.equal(result.queued,true);assert.equal(job.busy,false);assert.equal(job.status().phase,'queued');
 assert.ok(now>=4800);assert.deepEqual([...new Set(changes.map(s=>s.step))],['checking','audio','queue','dimming','ready']);
 assert.equal(job.acknowledge(job.value.id),false);
});
test('headless preparation has a bounded fallback, errors release the guard and no action is retried',async()=>{
 let now=0,calls=0;const job=new DevicePreparation({now:()=>now,sleep:async ms=>now+=ms});
 await job.run('reboot',async task=>{await task.dim();calls++;return {queued:true};});assert.ok(now>=6600&&now<8000);assert.equal(calls,1);
 await assert.rejects(job.run('power-off',async()=>{throw Error('pause failed');}),/pause failed/);assert.equal(job.status().phase,'failed');assert.equal(job.busy,false);
 assert.equal(job.acknowledge('old-request'),false);assert.throws(()=>{job.busy=true;job.assertAvailable();},/Please wait/);
});
function roomFixture({grouped=false,leader=false}={}){
 const calls=[],player=id=>({player_id:id,name:id,type:'player',provider:'squeezelite',available:true,volume_level:20,playback_state:'playing',supported_features:['pause','set_members','volume_set'],group_members:[]});
 const tb=player('tb'),rivo=player('rivo');if(grouped){tb.synced_to='rivo';rivo.group_members=['tb'];}if(leader){tb.group_members=['rivo'];rivo.synced_to='tb';}
 const music={status:'connected',config:{playerId:'tb',controlEnabled:true,volumeLimit:40},playerId:'rivo',players:[tb,rivo],playback:{queue:[]},async refresh(){},async selectPlayer(id){this.playerId=id;},transport:{async command(name,args){calls.push([name,args]);if(name.endsWith('set_members')){for(const id of args.player_ids_to_remove){const p=music.players.find(p=>p.player_id===id);p.synced_to=null;}music.players.find(p=>p.player_id===args.target_player).group_members=music.players.find(p=>p.player_id===args.target_player).group_members.filter(id=>!args.player_ids_to_remove.includes(id));}else if(name.endsWith('pause'))music.players.find(p=>p.player_id===args.player_id).playback_state='paused';}}};
 return {music,multiroom:new MultiroomService(music,{localId:'tb'}),calls,tb,rivo};
}
test('preparing a grouped local follower leaves just that follower and pauses only TuneBox',async()=>{
 const f=roomFixture({grouped:true});assert.equal(await prepareLocalPlayback(f),true);
 assert.deepEqual(f.calls,[['players/cmd/set_members',{target_player:'rivo',player_ids_to_add:[],player_ids_to_remove:['tb']}],['players/cmd/pause',{player_id:'tb'}]]);
 assert.equal(f.rivo.playback_state,'playing');assert.equal(f.music.playerId,'tb');
});
test('a playing local group leader is not silently dismantled or paused',async()=>{
 const f=roomFixture({leader:true});await assert.rejects(prepareLocalPlayback(f),/Move music/);assert.deepEqual(f.calls,[]);assert.equal(f.rivo.playback_state,'playing');
});
test('a queued volume value cannot leak into a newly selected room, even after an old failed response',async()=>{
 const calls=[],views=[];let release;const lane=new VolumeLane(v=>views.push(v));
 lane.configure(async e=>{calls.push(['old',e.value]);await new Promise(r=>release=r);return false;},'room-a');
 const first=lane.request(20);lane.request(21);lane.request(22);
 lane.configure(async e=>{calls.push(['new',e.value]);return true;},'room-b');lane.request(11);release();await first;
 assert.deepEqual(calls,[['old',20],['new',11]]);assert.equal(views.at(-1).value,null);
});
test('unmount discards pending volume and late responses cannot repaint a dead control',async()=>{
 let release;const views=[],calls=[],lane=new VolumeLane(v=>views.push(v));lane.configure(async e=>{calls.push(e.value);await new Promise(r=>release=r);},'a');
 const first=lane.request(10);lane.request(11);const before=views.length;lane.dispose();release();await first;assert.deepEqual(calls,[10]);assert.equal(views.length,before);
});
test('playback requests carry the original room graph and reject a stale group or malformed target',()=>{
 const rooms={selectedId:'tb',revision:'a'.repeat(64)},target=controlTarget(rooms),snapshot={mode:'music-assistant',controlTarget:target};
 const event=bindPlaybackEvent({type:'volume',value:20},snapshot);assert.deepEqual(event.target,target);assert.equal(requireControlTarget(target,rooms),target);
 assert.throws(()=>requireControlTarget(target,{...rooms,selectedId:'rivo'}),/changed/);assert.throws(()=>requireControlTarget(target,{...rooms,revision:'b'.repeat(64)}),/changed/);
 for(const bad of [{...target,force:true},{playerId:'tb'},null,[]])assert.throws(()=>requireControlTarget(bad,rooms));
 assert.equal(bindPlaybackEvent({type:'activity'},snapshot).target,undefined);
});
test('update elapsed time survives wall-clock changes, freezes after completion and rejects another boot',()=>{
 const value={status:'preparing',timing:{bootId:'boot',startedUptime:10,phaseUptime:20,reportedUptime:25}};
 assert.deepEqual(updateElapsed(value,{nowUptime:30,currentBoot:'boot'}),{elapsedMs:20000,phaseElapsedMs:10000});
 assert.deepEqual(updateElapsed({...value,status:'installed'},{nowUptime:500,currentBoot:'boot'}),{elapsedMs:15000,phaseElapsedMs:5000});
 assert.deepEqual(updateElapsed(value,{nowUptime:30,currentBoot:'new-boot'}),{});
 assert.equal(updateTiming({status:'preparing',elapsedMs:20000,startedAt:'1970-01-01',typicalSeconds:15},Date.now()).remainingSeconds,null);
 assert.equal(formatDuration(119.8),'2:00 min');assert.equal(formatDuration(59.8),'1:00 min');
});

test('dimming waits for the real controller and remains bounded if it does not respond',async()=>{
 let now=0;const sleep=async ms=>now+=ms;
 await waitForDim({read:()=>({supported:true,brightness:now>=300?5:60}),sleep,now:()=>now});assert.equal(now,300);
 now=0;await assert.rejects(waitForDim({read:()=>({supported:true,brightness:60}),sleep,now:()=>now,maximumMs:500}),/not confirmed/);assert.equal(now,500);
 await waitForDim({read:()=>null});
});
test('3.27.2: dimming from full brightness is confirmed within the display service\'s real ramp',async()=>{
 const {waitForDim,dimConfirmMs}=await import('../server/device-preparation.js');
 // The same smoothing as deploy/display/control.py: every 250 ms at most 3 points, 22 % of the remaining distance.
 const ramp=ms=>{let current=100;for(let t=250;t<=ms;t+=250)current+=Math.max(-3,Math.min(3,(5-current)*.22));return Math.round(current);};
 let now=0;const sleep=async ms=>{now+=ms;};
 await waitForDim({read:()=>({supported:true,brightness:ramp(now)}),sleep,now:()=>now});
 assert.ok(now<dimConfirmMs,`confirmed after ${now} ms`);assert.ok(now>4000,'longer than the former 4 s limit, which refused it');
});
test('3.28.11: the install timer keeps counting each second from the last device reading, also while services restart',()=>{
 const at=1_000_000,info={status:'installing',elapsedMs:65000,receivedAt:at,typicalSeconds:300};
 assert.equal(updateTiming(info,at).elapsedSeconds,65);
 assert.equal(updateTiming(info,at+1000).elapsedSeconds,66);
 assert.equal(updateTiming({...info,status:'restarting'},at+30000).elapsedSeconds,95,'no new status during a restart: still counting');
 assert.equal(updateTiming(info,at+30000).remainingSeconds,205);
 assert.equal(updateTiming({...info,status:'installed'},at+30000).elapsedSeconds,null,'stops once finished');
 assert.equal(updateTiming({status:'installing',elapsedMs:65000},at+5000).elapsedSeconds,65,'without a reading time it shows the reading itself');
});
