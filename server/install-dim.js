import {mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {atomicJson,readJson} from '../deploy/manager/io.mjs';

/** Phases of the updater during which the screen is dimmed. */
export const dimPhases=Object.freeze(['downloading','verifying','preparing','installing','restarting','checking-health']);
export const installBrightness=5;

/** 3.25 (owner, 2 December 2026: "dim the screen during installation"): the backlight is a large share of the
 * power draw, and installs were the moment the supply dipped. While the updater works, the display goes to the
 * lowest brightness; the progress stays visible. The owner's own brightness is saved in `install-dim.json` and put
 * back when the install ends, also after an app restart or a power cut in the middle (the file survives). It only
 * uses the saved display settings that the display service already reads; no system file changes. */
export class InstallDim{
 constructor({directory,preferences,onChange=()=>{},read=readJson,write=atomicJson,remove=path=>rmSync(path,{force:true})}){
  Object.assign(this,{directory,preferences,onChange,write,remove});this.path=join(directory,'install-dim.json');
  const saved=read(this.path,null);
  this.saved=saved?.schema===1&&['manual','auto'].includes(saved.brightnessMode)&&Number.isFinite(saved.brightness)?saved:null;
 }
 get active(){return !!this.saved;}
 update(phase){return dimPhases.includes(phase)?this.dim():this.restore();}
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
