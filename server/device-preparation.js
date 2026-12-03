import {randomUUID} from 'node:crypto';
import {preparationLabel,preparationTiming} from '../shared/device-preparation.js';
const conflict=message=>Object.assign(Error(message),{status:409});

/** Monotonic, bounded preparation shared by explicit install/reboot/shutdown. */
export class DevicePreparation{
  constructor({changed=()=>{},sleep=ms=>new Promise(r=>setTimeout(r,ms)),now=()=>performance.now(),timing=preparationTiming}={}){Object.assign(this,{changed,sleep,now,timing});this.busy=false;this.value=null;}
  status(){return this.value?{...this.value,elapsedMs:Math.round(Math.max(0,(this.value.phase==='working'?this.now():this.finished)-this.started))}:null;}
  resetSimulation(){if(!this.busy&&this.value?.simulated)this.value=null;}
  assertAvailable(){if(this.busy)throw conflict('TuneBox is preparing a device action. Please wait.');}
  acknowledge(id){if(this.busy&&this.value?.id===id&&this.value.step==='dimming'){this.acknowledged=true;return true;}return false;}
  async stage(step,work=async()=>{},minimum=this.timing.stepMs){
    this.value={...this.value,step,label:preparationLabel(step)};this.changed();const started=this.now();
    const result=await work();const remaining=minimum-(this.now()-started);if(remaining>0)await this.sleep(remaining);return result;
  }
  async dim(beforeReady=async()=>{}){
    await this.stage('dimming',async()=>{
      const deadline=this.now()+this.timing.ackTimeoutMs;
      // The visible animation acknowledges after a painted frame and fade. A
      // headless/remote action has a bounded fallback, never an infinite wait.
      while(!this.acknowledged&&this.now()<deadline)await this.sleep(Math.min(100,deadline-this.now()));
      await beforeReady();
    },this.timing.dimMs);
    await this.stage('ready',async()=>{},this.timing.readyMs);
    this.handoff=true;this.changed();
  }
  async run(action,work){
    if(!['install','reboot','power-off'].includes(action))throw conflict('Unsupported device preparation');
    this.assertAvailable();this.busy=true;this.handoff=false;this.started=this.now();this.acknowledged=false;
    this.value={id:randomUUID(),action,phase:'working',step:'checking',label:preparationLabel('checking')};this.changed();
    try{
      await this.stage('checking',async()=>{},this.timing.noticeMs);
      const result=await work(this);
      this.finished=this.now();this.value={...this.value,phase:'queued',simulated:result?.simulated===true};this.changed();return result;
    }catch(error){this.finished=this.now();this.value={...this.value,phase:'failed',label:'Preparation stopped. Your settings are kept.'};this.changed();throw error;}
    finally{this.busy=false;this.changed();}
  }
}

/** Detach only the local output, then pause it. Other rooms keep their queues. */
export async function prepareLocalPlayback({music,multiroom,bluetooth=()=>({}),manage,runtime}){
  let paused=false;
  if(bluetooth().active)await manage({command:'bluetooth-stop',args:{}});
  if(!music){if(runtime.playback?.playing){runtime.dispatch({type:'pause'});paused=true;}return paused;}
  if(music.status!=='connected')return false;
  await music.refresh();let rooms=multiroom.status(),local=rooms.rooms.find(p=>p.id===rooms.localId);
  if(!local?.available)throw conflict('The local TuneBox player is unavailable. Reconnect it before continuing.');
  if(local.parentId){await multiroom.act({action:'leave',playerId:local.id,revision:rooms.revision,confirmed:true});rooms=multiroom.status();local=rooms.rooms.find(p=>p.id===rooms.localId);}
  if(local?.members.length){
    if(local.staticMembers.length)throw conflict('This TuneBox has permanent group members. Separate or pause that group in Rooms before continuing.');
    if(local.state==='playing')throw conflict('TuneBox leads the playing group. Move music to another room in Rooms before continuing.');
    await multiroom.act({action:'group',playerId:local.id,revision:rooms.revision,members:[],confirmed:true});rooms=multiroom.status();local=rooms.rooms.find(p=>p.id===rooms.localId);
  }
  if(!local||local.parentId||local.members.length)throw conflict('The group change is still pending. Check Rooms before continuing.');
  if(rooms.selectedId!==local.id){await multiroom.act({action:'select',playerId:local.id,revision:rooms.revision});rooms=multiroom.status();}
  if(local.state==='playing'){
    await multiroom.act({action:'pause',playerId:local.id,revision:rooms.revision});paused=true;
  }
  return paused;
}

/** Observe the existing controller without writing hardware or waiting indefinitely. */
/** 3.27.2: the display service dims smoothly (at most 3 points per 0.25 s, slower near the target), so from full
 * brightness it reaches 5 % after about 10 s. The former 4 s limit refused every install from a bright screen
 * (owner's Pi, 3 December 2026: "geen confirmatie of scherm gedimd is"). Allow the real ramp, still bounded. */
export const dimConfirmMs=12000;
export async function waitForDim({read,now=()=>performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),maximumMs=dimConfirmMs}){
 const deadline=now()+maximumMs;
 while(now()<deadline){
  let value;try{value=read();}catch{return;}
  if(!value?.supported||!Number.isFinite(value.brightness))return;
  if(value.brightness<=5)return;
  await sleep(Math.min(100,deadline-now()));
 }
 throw conflict('The display has not confirmed dimming. The update has not started.');
}
