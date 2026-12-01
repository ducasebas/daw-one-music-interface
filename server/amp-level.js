import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {atomicJson,readJson} from '../deploy/manager/io.mjs';

const gainName=/^Channel (Left|Right) Gain$/;
/** When TuneBox has never seen a healthy level (a new device): TuneBox's standard channel gain, 0 dB, the same as
 * Sound → Reset. The manager still lowers it automatically when the EQ boosts (headroom rule). Not lower than needed. */
export const firstLevelDb=0;

/** 3.21.2: the amplifier must never stay silent by accident. On 1 December 2026 the owner's channel gains stayed at
 * −110 dB after a resume: the manager's standby record was gone, and ALSA had stored the muted gains at a shutdown.
 * This guard remembers the last healthy channel gains and, when the amplifier is not paused on purpose but both
 * gains sit at their minimum, puts the remembered level back — never louder than it was, and only through the
 * manager's validated `dsp-set`. It changes no Music Assistant volume and no room or queue. */
export class AmpLevelGuard{
 constructor({directory,manage,blocked=()=>false,log=()=>{},read=readJson,write=atomicJson}){
  Object.assign(this,{directory,manage,blocked,log,write});this.path=join(directory,'amp-level.json');
  const saved=read(this.path,null);
  this.remembered=saved?.schema===1&&Array.isArray(saved.gains)&&saved.gains.length===2&&saved.gains.every(g=>Number.isInteger(g?.id)&&typeof g.name==='string'&&gainName.test(g.name)&&Number.isInteger(g.value))?saved.gains:null;
  this.running=null;
 }
 static gains(state){return Array.isArray(state?.controls)?state.controls.filter(c=>gainName.test(c?.name)&&Number.isInteger(c.id)&&Number.isInteger(c.value)&&Number.isInteger(c.min)&&Number.isInteger(c.max)):[];}
 /** Remember the current gains when they are healthy (both above their minimum). */
 async remember(){
  if(this.blocked())return false;
  let state;try{state=await this.manage({command:'dsp'});}catch{return false;}
  const gains=AmpLevelGuard.gains(state);
  if(gains.length!==2||gains.some(g=>g.value<=g.min))return false;
  const value=gains.map(g=>({id:g.id,name:g.name,value:g.value}));
  if(JSON.stringify(value)===JSON.stringify(this.remembered))return true;
  try{mkdirSync(this.directory,{recursive:true,mode:0o700});this.write(this.path,{schema:1,gains:value});this.remembered=value;return true;}catch{return false;}
 }
 /** Called when the amplifier should be audible (not paused, not lowered on purpose). Returns what it did. */
 ensure({paused=false,lowered=false}={}){
  if(this.running)return this.running;
  this.running=(async()=>{
   if(paused||lowered||this.blocked())return 'skipped';
   let state;try{state=await this.manage({command:'dsp'});}catch{return 'unavailable';}
   const gains=AmpLevelGuard.gains(state);
   if(state?.supported===false||gains.length!==2)return 'unavailable';
   if(gains.some(g=>g.value>g.min)){await this.remember();return 'audible';}
   const controls=gains.map(g=>{
    const known=this.remembered?.find(r=>r.id===g.id&&r.name===g.name);
    const target=known?known.value:Math.max(g.min,Math.min(g.max,firstLevelDb));
    return {id:g.id,value:Math.max(g.min,Math.min(g.max,target))};
   });
   try{await this.manage({command:'dsp-set',args:{controls}});}catch(e){this.log('Amplifier level could not be restored: '+e.message);return 'failed';}
   this.log('Amplifier level restored to '+controls.map(c=>c.value).join(' / ')+' dB: it was silent without a pause.');
   return this.remembered?'restored':'restored-first-level';
  })().finally(()=>{this.running=null;});
  return this.running;
 }
}
