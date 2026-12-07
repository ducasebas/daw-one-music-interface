import {atomicJson,readJson} from '../deploy/manager/io.mjs';
import {join} from 'node:path';
import {ampStepFor,ampPercent} from '../shared/volume-curve.js';

/** The wall's volume belongs to its amplifier, never the selected MA queue/player/group. */
export class OutputVolume{
 constructor({manage,music,localId,directory,onChange=()=>{},read=readJson,write=atomicJson}){
  Object.assign(this,{manage,music,localId,onChange,write});this.path=join(directory,'output-volume.json');
  this.setup=read(this.path,{});this.state={supported:false};this.loading=null;this.configuring=false;this.intent=0;
 }
 status(){return {...this.state,setupRequired:!!this.music&&!(this.setup.schema===1&&this.setup.localId===this.localId&&this.setup.serverUrl===this.music.config.url&&this.setup.fixedInput===true),configuring:this.configuring};}
 async refresh(){
  if(this.loading)return this.loading;
  const intent=this.intent;
  this.loading=this.manage({command:'output-level'}).then(v=>{if(intent===this.intent)this.accept(v);return this.status();}).catch(()=>this.status()).finally(()=>{this.loading=null;});
  return this.loading;
 }
 accept(value){
  if(value?.supported!==true||!/^[-a-f0-9]{36}$/.test(value.sessionId)||!Number.isInteger(value.value)||value.value<0||value.value>100||typeof value.muted!=='boolean')throw Error('The local amplifier returned an invalid volume');
  if(this.state.sessionId&&this.state.sessionId!==value.sessionId)this.intent++;
  // 3.28.3: the manager reports its linear step; the wall shows the natural (audio-taper) percentage.
  this.state={...value,step:value.value,value:ampPercent(value.value),...(Number.isInteger(value.restoreValue)?{restoreStep:value.restoreValue,restoreValue:ampPercent(value.restoreValue)}:{})};this.onChange();
 }
 /** The manager step for a wall percentage. A one-percent press always moves at least one amplifier step. */
 stepFor(percent,limit=100){
  let step=ampStepFor(percent);const current=this.state.step;
  if(Number.isInteger(current)&&Number.isInteger(this.state.value)&&percent>0){
   if(percent<this.state.value&&step>=current)step=Math.max(1,current-1);
   if(percent>this.state.value&&step<=current)step=current+1;
  }
  // The device manager applies the same saved ceiling to its own step; never ask it for more.
  return Math.max(0,Math.min(100,Number.isInteger(limit)?limit:100,step));
 }
 async control(event,{limit=40,muteLevel=2}={}){
  // 3.28.3: `limit` is the saved ceiling in amplifier steps, as the device manager enforces it; the wall works on
  // the natural scale, so its ceiling there is the same level expressed as a percentage.
  const steps=limit;limit=ampPercent(steps);
  if(!['volume','mute'].includes(event.type))throw Error('Unsupported local volume action');
  const quiet=event.type==='mute'&&event.value===true||event.type==='volume'&&event.value===0;
  if(this.inputChanging&&!quiet)throw Error('The local input is being configured at volume 0. Wait for setup to finish.');
  if(!quiet&&event.outputId!==undefined&&event.outputId!==this.state.sessionId)throw Error('The local amplifier restarted. Adjust its current volume again.');
  if(event.type==='volume'&&(!Number.isInteger(event.value)||event.value<0||event.value>limit))throw Error('Volume exceeds the saved TuneBox limit');
  if(event.type==='mute'&&typeof event.value!=='boolean')throw Error('Choose mute or unmute');
  // No MA call, room lookup, controlEnabled flag or room-operation lock on this path.
  const args={...(event.type==='volume'?{value:this.stepFor(event.value,steps),muted:false}:{muted:event.value,...(event.value&&this.state.softMuteSupported?{muteLevel:Math.min(steps,Number.isInteger(muteLevel)&&muteLevel>=0&&muteLevel<=10?muteLevel:2)}:{})}),...(this.state.sessionId?{sessionId:this.state.sessionId}:{})};
  const intent=++this.intent;
  try{const result=await this.manage({command:'output-volume',args});if(intent===this.intent)this.accept(result);return this.status();}
  catch(e){await this.refresh();throw e;}
 }
 async configureMusic(){
  if(this.configuring)throw Error('Local volume setup is already running');
  this.configuring=true;this.onChange();
  try{
   const music=this.music,id=this.localId;
   if(!music||music.status!=='connected'||!music.config.controlEnabled||!id)throw Error('Connect Music Assistant with control enabled to finish the local input setup');
   const players=await music.transport.command('players/all',{}, {maxItems:256});
   const own=players?.find(p=>p.player_id===id);
   if(!own||own.available!==true||own.type!=='player'||own.provider!=='squeezelite')throw Error('Verify this TuneBox Squeezelite player before configuring the local input');
   const config=await music.transport.playerConfig(id);
   if(config?.player_id!==id)throw Error('The local player settings did not match this TuneBox');
   const entry=(data,key)=>{const e=Array.isArray(data.values)?data.values.find(v=>v.key===key):data.values?.[key];return e&&typeof e==='object'?e.value??e.default_value:e;};
   // A previous external volume redirect must never receive the fixed-input command.
   if(!['native','none'].includes(entry(config,'volume_control')))throw Error('Choose native volume for this TuneBox in Music Assistant before continuing');
   this.inputChanging=true;
   await this.control({type:'volume',value:0});
   // Hardware is verified at its minimum before an input-level change. Never auto-restore louder.
   if(entry(config,'volume_control')==='none')await music.transport.savePlayerConfig(id,{volume_control:'native'});
   await music.transport.control(id,'volume',100);
   await music.transport.savePlayerConfig(id,{volume_control:'none',mute_control:'none'});
   const result=await music.transport.playerConfig(id);
   if(result?.player_id!==id||entry(result,'volume_control')!=='none'||entry(result,'mute_control')!=='none')throw Error('Music Assistant did not confirm fixed local input settings');
   const setup={schema:1,localId:id,serverUrl:music.config.url,fixedInput:true};this.write(this.path,setup);this.setup=setup;
   return this.status();
  }finally{this.inputChanging=false;this.configuring=false;this.onChange();}
 }
}
