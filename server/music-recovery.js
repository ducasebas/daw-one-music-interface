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
 }
 save(standby){
  if(!this.currentBoot)return false;
  try{mkdirSync(this.directory,{recursive:true,mode:0o700});this.write(this.path,{schema:1,bootId:this.currentBoot,standby:standby===true});this.value=standby===true;return true;}catch{return false;}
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
 * Reconnecting never restores the amplifier level automatically. */
export class MusicRecovery {
 constructor({context,pause,onChange=()=>{}}){Object.assign(this,{context,pauseLocal:pause,onChange});this.phase='idle';this.attempted=false;this.pending=null;this.closed=false;}
 status(){return {phase:this.phase};}
 update(){
  if(this.closed)return;
  const c=this.context();
  if(!c.configured||c.status==='connected'&&!c.playbackFailed){this.attempted=false;if(!this.pending)this.phase='idle';return;}
  if(c.blocked){if(!this.pending)this.phase='unaffected';return;}
  if(c.standby){if(!this.pending)this.phase='paused';return;}
  // An ordinary initial handshake is not a lost connection. Once a failure occurs,
  // automatic reconnect attempts belong to the same outage, not new pause requests.
  if(!this.attempted&&(c.playbackFailed||c.status==='disconnected'&&c.failed))void this.pause().catch(()=>{});
 }
 pause(){
  if(this.pending)return this.pending;
  const c=this.context();
  if(this.closed||!c.configured||c.status==='connected'&&!c.playbackFailed||c.blocked)return Promise.reject(Error('Local pause is not available for the current audio source.'));
  if(c.standby){this.phase='paused';return Promise.resolve();}
  this.attempted=true;this.phase='pausing';this.onChange();
  this.pending=Promise.resolve().then(()=>this.pauseLocal()).then(()=>{this.phase='paused';},()=>{this.phase='failed';throw Error('Automatic local pause failed. Try again.');}).finally(()=>{this.pending=null;if(!this.closed)this.onChange();});
  return this.pending;
 }
 close(){this.closed=true;}
}
