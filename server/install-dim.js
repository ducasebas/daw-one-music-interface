import {mkdirSync,rmSync,readFileSync} from 'node:fs';
import {uptime} from 'node:os';
import {join} from 'node:path';
import {atomicJson,readJson} from '../deploy/manager/io.mjs';

/** Phases of the updater during which the screen is dimmed. */
export const dimPhases=Object.freeze(['downloading','verifying','preparing','installing','restarting','checking-health']);
export const installBrightness=5;
const boot=()=>{try{return readFileSync('/proc/sys/kernel/random/boot_id','utf8').trim();}catch{return 'unknown';}};

/** 3.25 (owner, 2 December 2026: "dim the screen during installation"): the backlight is a large share of the
 * power draw, and installs were the moment the supply dipped. While the updater works, the display goes to the
 * lowest brightness; the progress stays visible. The owner's own brightness is saved in `install-dim.json` and put
 * back when the install ends, also after an app restart or a power cut in the middle (the file survives). It only
 * uses the saved display settings that the display service already reads; no system file changes. */
export class InstallDim{
 constructor({directory,preferences,onChange=()=>{},read=readJson,write=atomicJson,remove=path=>rmSync(path,{force:true}),now=()=>uptime()*1000,bootId=boot()}){
  Object.assign(this,{directory,preferences,onChange,write,remove,now,bootId});this.path=join(directory,'install-dim.json');
  const saved=read(this.path,null);
  this.saved=saved?.schema===1&&['manual','auto'].includes(saved.brightnessMode)&&Number.isFinite(saved.brightness)?saved:null;
 }
 get active(){return !!this.saved;}
 update(phase){
  if(dimPhases.includes(phase)){
   if(this.saved?.pending){delete this.saved.pending;try{this.write(this.path,this.saved);}catch{}}
   return this.dim();
  }
  const pending=this.saved?.pending,elapsed=pending?this.now()-pending.at:Infinity;
  if(pending?.bootId===this.bootId&&elapsed>=0&&elapsed<120000&&!['error','rolled-back','installed','waiting-idle','waiting-window','paused','no-release','not-configured'].includes(phase))return false;
  return this.restore();
 }
 hold(){
  this.dim();if(!this.saved)return false;
  this.saved.pending={bootId:this.bootId,at:this.now()};try{this.write(this.path,this.saved);}catch{}
  return true;
 }
 dim(){
  if(this.saved)return false;
  const current=this.preferences.get(),display=current.display||{};
  const saved={schema:1,brightnessMode:display.brightnessMode==='auto'?'auto':'manual',brightness:Number.isFinite(display.brightness)?display.brightness:80};
  try{mkdirSync(this.directory,{recursive:true,mode:0o700});this.write(this.path,saved);}catch{return false;}
  this.saved=saved;
  try{this.preferences.save(current.revision,{display:{...display,brightnessMode:'manual',brightness:installBrightness}});this.onChange();}catch{}
  return true;
 }
 restore(){
  if(!this.saved)return false;
  const saved=this.saved,current=this.preferences.get(),display=current.display||{};
  try{this.preferences.save(current.revision,{display:{...display,brightnessMode:saved.brightnessMode,brightness:saved.brightness}});}catch{return false;}
  this.saved=null;this.remove(this.path);this.onChange();
  return true;
 }
}
