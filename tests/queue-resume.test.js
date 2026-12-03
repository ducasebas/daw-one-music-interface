import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {QueueResume} from '../server/queue-resume.js';
import {normalizeMusic} from '../server/ma-service.js';

function fixture(){
 const directory=mkdtempSync(join(tmpdir(),'tb-resume-')),calls=[],context={serverUrl:'http://music.local',localId:'tb'};
 const track={id:'queue-item-1',mediaKey:'a'.repeat(64),title:'Track',duration:240};
 const music={status:'connected',playerId:'tb',config:{controlEnabled:true,volumeLimit:40},playback:{queueId:'tb',queue:[track],index:0,position:72,observedAt:100000,playing:true},async refresh(){},transport:{async command(...args){calls.push(args);}}};
 let independent=true,volume=20;
 const multiroom={localIndependent:()=>independent,status:()=>({rooms:[{id:'tb',available:true,volume}]})};
 return {directory,context,music,multiroom,calls,group:()=>independent=false,loud:()=>volume=80,cleanup:()=>rmSync(directory,{recursive:true,force:true})};
}
test('only the local independent queue is checkpointed, with bounded writes and no automatic replay',()=>{
 const f=fixture();try{
  let now=101000;const store=new QueueResume({directory:f.directory,currentBoot:'boot-1',now:()=>now});
  assert.equal(store.capture(f.context,f.music,f.multiroom),true);assert.equal(JSON.parse(readFileSync(join(f.directory,'queue-resume.json'))).position,73);
  now+=2000;assert.equal(store.capture(f.context,f.music,f.multiroom),false);
  f.group();assert.equal(store.capture(f.context,f.music,f.multiroom,{force:true}),false);assert.deepEqual(f.calls,[]);
 }finally{f.cleanup();}
});
test('after reboot a matching retained queue resumes only on explicit request, locally and at the saved position',async()=>{
 const f=fixture();try{
  const before=new QueueResume({directory:f.directory,currentBoot:'old',now:()=>100000});before.capture(f.context,f.music,f.multiroom);
  f.music.playback.playing=false;f.music.playback.position=0;
  const after=new QueueResume({directory:f.directory,currentBoot:'new'});
  assert.equal(after.status(f.context,f.music,f.multiroom).position,72);assert.deepEqual(f.calls,[]);
  assert.equal(after.capture(f.context,f.music,f.multiroom),false,'startup state must not erase the old resume point');
  await after.resume(f.context,f.music,f.multiroom,'a'.repeat(64));
  assert.deepEqual(f.calls,[['player_queues/play_index',{queue_id:'tb',index:'queue-item-1',seek_position:72,fade_in:true}]]);
  assert.equal(after.status(f.context,f.music,f.multiroom),null);
 }finally{f.cleanup();}
});
test('a different server, queue, group, item or high volume cannot restore old music',async()=>{
 for(const change of [f=>f.group(),f=>f.loud(),f=>f.music.playerId='rivo',f=>f.music.playback.queueId='rivo',f=>f.music.playback.queue[0].id='changed',f=>f.context.serverUrl='http://another.local']){
  const f=fixture();try{new QueueResume({directory:f.directory,currentBoot:'old',now:()=>100000}).capture(f.context,f.music,f.multiroom);f.music.playback.playing=false;const after=new QueueResume({directory:f.directory,currentBoot:'new'});change(f);
   await assert.rejects(after.resume(f.context,f.music,f.multiroom,'a'.repeat(64)));assert.deepEqual(f.calls,[]);
  }finally{f.cleanup();}
 }
});
test('an inactive local Music Assistant queue stays visible and paused without showing another source queue',()=>{
 const item={queue_item_id:'saved',name:'Saved track',duration:180};
 const player={player_id:'tb',available:true,playback_state:'idle',supported_features:['volume_set'],volume_level:20};
 const state=normalizeMusic({player,queue:{queue_id:'tb',active:false,current_item:item,resume_pos:45,items:12},items:[item]});
 assert.equal(state.queue[0].id,'saved');assert.equal(state.playing,false);assert.equal(state.queueId,'tb');assert.equal(state.queueSize,12);assert.equal(state.position,45);
 const other=normalizeMusic({player,queue:{queue_id:'rivo',active:false,current_item:item},items:[item]});assert.equal(other.queue[0].id,'none');
});
