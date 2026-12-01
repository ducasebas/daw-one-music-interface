import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {atomicJson,readJson} from '../deploy/manager/io.mjs';
import {bootId} from './boot-rooms.js';

/** The amplifier's standby record survives an app/OTA restart. Retain its UI state for
 * that same kernel boot. A new boot forgets it, so restoreAfterBoot must also undo the
 * manager's gain record: ALSA restores the muted gains at boot. No gains are stored here. */
export class LocalPauseStore {
 constructor({directory,currentBoot=bootId(),read=readJson,write=atomicJson}){
  Object.assign(this,{directory,currentBoot,write});this.path=join(directory,'local-pause.json');
  const saved=read(this.path,{});this.freshBoot=!!currentBoot&&saved?.bootId!==currentBoot;this.value=!!currentBoot&&saved?.schema===1&&saved.bootId===currentBoot&&saved.standby===true;
  // 3.21.1: whether TuneBox paused by itself (lost Music Assistant or a playback fault), so it may resume by itself.
  this.automatic=this.value&&saved.automatic===true;
 }
 save(standby,{automatic=false}={}){
  if(!this.currentBoot)return false;
  const auto=standby===true&&automatic===true;
  try{mkdirSync(this.directory,{recursive:true,mode:0o700});this.write(this.path,{schema:1,bootId:this.currentBoot,standby:standby===true,...(auto?{automatic:true}:{})});this.value=standby===true;this.automatic=auto;return true;}catch{return false;}
 }
}

/** After a new kernel boot, undo a local pause or lowered local volume left by the previous
 * boot. Nothing plays after a boot until a queue starts, and Music Assistant's volume still
 * applies. A pause made during this boot (paused()) is never undone. Returns true once restored. */
export async function restoreAfterBoot({store,manage,paused=()=>false,attempts=6,wait=ms=>new Promise(r=>setTimeout(r,ms)),log=()=>{}}){
 if(!store.freshBoot)return false;
 for(let i=0;i<attempts;i++){
  if(paused())return false;
  try{await manage({command:'local-standby',args:{enabled:false}});await manage({command:'local-volume',args:{step:0}});store.save(false);store.freshBoot=false;log('Local amplifier level restored after boot.');return true;}
  catch(e){if(/unavailable/i.test(e.message)){store.save(false);store.freshBoot=false;return false;}log('Local amplifier restore after boot failed: '+e.message);if(i<attempts-1)await wait(10000);}
 }
 return false;
}

/** Loss of Music Assistant silences this amplifier once, without sending a room/queue command.
 * 3.21.1 (owner, 1 December 2026: "this must happen automatically from now on"): a pause TuneBox made by itself
 * is undone by itself once Music Assistant is connected again without a playback fault. A pause the owner made
 * (button, screen, manual pause) is never undone automatically. Music Assistant's own volume still applies. */
export class MusicRecovery {
 constructor({context,pause,resume=async()=>{},onChange=()=>{},retryMs=30000,now=Date.now}){Object.assign(this,{context,pauseLocal:pause,resumeLocal:resume,onChange,retryMs,now});this.phase='idle';this.attempted=false;this.pending=null;this.resuming=null;this.resumeAt=0;this.closed=false;}
 status(){return {phase:this.phase};}
 update(){
  if(this.closed)return;
  const c=this.context();
  if(!c.configured||c.status==='connected'&&!c.playbackFailed){
   this.attempted=false;
   if(c.configured&&c.standby&&c.automatic&&!c.blocked&&!this.pending)void this.resume().catch(()=>{});
   else if(!this.pending&&!this.resuming)this.phase='idle';
   return;
  }
  if(c.blocked){if(!this.pending)this.phase='unaffected';return;}
  if(c.standby){if(!this.pending)this.phase='paused';return;}
  // An ordinary initial handshake is not a lost connection. Once a failure occurs,
  // automatic reconnect attempts belong to the same outage, not new pause requests.
  if(!this.attempted&&(c.playbackFailed||c.status==='disconnected'&&c.failed))void this.pause({automatic:true}).catch(()=>{});
 }
 pause({automatic=false}={}){
  if(this.pending)return this.pending;
  const c=this.context();
  if(this.closed||!c.configured||c.status==='connected'&&!c.playbackFailed||c.blocked)return Promise.reject(Error('Local pause is not available for the current audio source.'));
  if(c.standby){this.phase='paused';return Promise.resolve();}
  this.attempted=true;this.phase='pausing';this.onChange();
  this.pending=Promise.resolve().then(()=>this.pauseLocal({automatic})).then(()=>{this.phase='paused';},()=>{this.phase='failed';throw Error('Automatic local pause failed. Try again.');}).finally(()=>{this.pending=null;if(!this.closed)this.onChange();});
  return this.pending;
 }
 /** Undo an automatic pause; a failed attempt is retried on a later update, at most every retryMs. */
 resume(){
  if(this.resuming)return this.resuming;
  if(this.now()<this.resumeAt)return Promise.resolve(false);
  this.resumeAt=this.now()+this.retryMs;this.phase='resuming';this.onChange();
  this.resuming=Promise.resolve().then(()=>this.resumeLocal()).then(()=>{this.phase='idle';return true;},()=>{this.phase='paused';return false;}).finally(()=>{this.resuming=null;if(!this.closed)this.onChange();});
  return this.resuming;
 }
 close(){this.closed=true;}
}
