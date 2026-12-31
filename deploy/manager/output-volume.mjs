import {randomUUID} from 'node:crypto';
import {atomicJson,readJson} from './io.mjs';
import {muteFadeMs} from '../../shared/volume.js';

// Pinned TAS58xx driver: raw 103 = 0 dB; 127 would add 24 dB. Never expose that boost.
// This master control is separate from the EQ and its two channel/headroom gains.
export const outputRange=Object.freeze({min:0,max:127,unity:103,floor:43});
export function parseOutputVolume(text){
 const match=String(text).match(/^numid=(\d+),[^\n]*name='Digital Volume'\s*\n\s*; type=INTEGER,access=[^,\n]+,values=1,min=0,max=127(?:,step=\d+)?\s*\n\s*: values=(\d+)\s*$/m);
 if(!match||Number(match[2])>127)throw Error('The local amplifier volume control could not be verified');
 return Number(match[2]);
}
/**
 * 3.30.11 (owner, 31 December 2026): ticks at low volume while music plays, gone a few steps louder. The TAS5825M runs
 * Hybrid modulation, which adapts its switching to the digital signal level. The owner's listening test at Digital
 * Volume 79: ticks; Analog Gain −6 dB with Digital Volume 85 (equally loud): no ticks. So at low levels the amplifier
 * now takes part of the attenuation in its analog stage (Analog Gain, 0.5 dB per ALSA step, 31 = 0 dB, at most
 * −15 dB here) and keeps the digital level at or above lowLevel.min. The total level ("raw", 1 dB per step, 103 =
 * 0 dB) is exactly what it was for every volume step, the digital volume never exceeds 0 dB, and the ceiling, mute
 * and make-up all keep working on that total. The split only changes when the digital level would leave
 * [lowLevel.min, unity], so ordinary knob turns write the digital volume only. Without a verified Analog Gain
 * control the controller behaves exactly as before.
 */
export const analogRange=Object.freeze({max:31,maxCutDb:15});
export const lowLevel=Object.freeze({min:85,target:92});
export function parseAnalogGain(text){
 const match=String(text).match(/^numid=\d+,[^\n]*name='Analog Gain'\s*\n\s*; type=INTEGER,access=[^,\n]+,values=1,min=0,max=31(?:,step=\d+)?\s*\n\s*: values=(\d+)\s*(?:\n\s*\| dBscale-min=(-?[\d.]+)dB,step=([\d.]+)dB[^\n]*)?\s*$/m);
 if(!match||Number(match[1])>31)throw Error('The amplifier analog gain could not be verified');
 if(match[2]!==undefined&&(Number(match[2])!==-15.5||Number(match[3])!==.5))throw Error('The amplifier analog gain has an unexpected scale');
 return Number(match[1]);
}
/** Analog cut in whole dB for an ALSA Analog Gain value; an odd (half-dB) value counts as the smaller cut, so the
 * estimated total is never quieter than the real one. */
export const analogCut=analog=>Math.floor((analogRange.max-analog)/2);
/** Digital level and analog cut for a total level. Keeps the current cut while the digital level stays in range. */
export function outputSplit(level,cut=0){
 if(!Number.isInteger(level)||level<=0)return {digital:0,cut:Number.isInteger(cut)?cut:0};
 if(Number.isInteger(cut)&&cut>=0&&cut<=analogRange.maxCutDb&&level+cut>=lowLevel.min&&level+cut<=outputRange.unity)return {digital:level+cut,cut};
 const next=Math.max(0,Math.min(analogRange.maxCutDb,lowLevel.target-level,outputRange.unity-level));
 return {digital:level+next,cut:next};
}
export const outputRaw=value=>value===0?0:outputRange.floor+Math.floor(value*.6);
export const outputPercent=raw=>raw===0?0:Math.max(1,Math.min(100,Math.round((raw-outputRange.floor)/.6)));
/** Fixed-input setup cannot be rolled back to a GUI that lacks the local amplifier controls. */
export function outputRollbackCompatible(setup,previous,{read=readJson}={}){
 if(setup?.schema!==1||setup.fixedInput!==true)return true;
 const manifest=typeof previous==='string'?read(previous+'/release-manifest.json',null):null;
 return manifest?.schema===1&&Array.isArray(manifest.files)&&manifest.files.some(f=>f?.path==='server/output-volume.js')&&manifest.files.some(f=>f?.path==='deploy/manager/output-volume.mjs');
}

/** A separate, bounded ALSA lane: it never waits for MA, room edits, DSP or setup jobs. */
export function outputVolumeController({run,path='/var/lib/daw-one-manager/output-volume.json',read=readJson,write=atomicJson,limit=async()=>40,clock=()=>performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const sessionId=randomUUID();let tail=Promise.resolve(),saved=read(path,{}),lastLimit=40,quietEpoch=0,intentEpoch=0,lastRaw=null,lastWrite=-Infinity,hw={digital:null,analog:null};
 const valid=s=>s?.schema===1&&Number.isInteger(s.value)&&s.value>=0&&s.value<=100&&typeof s.muted==='boolean'&&(s.muteLevel===undefined||Number.isInteger(s.muteLevel)&&s.muteLevel>=0&&s.muteLevel<=10);
 if(!valid(saved))saved={schema:1,value:0,muted:false};
 const exclusive=fn=>{const job=tail.catch(()=>{}).then(fn);tail=job.catch(()=>{});return job;};
 async function digitalRead(){
  let text;
  try{text=await run('/usr/bin/amixer',['-c','LouderRaspberry','cget',"name=Digital Volume"],{timeout:2000});}
  catch(e){
   // amixer prints the real integer, then may fail while asking for absent TLV metadata.
   // Accept only this targeted read, this exact warning and a fully validated control.
   if(typeof e.stdout!=='string'||!/^amixer: Control [^\r\n]+ element TLV read error: No such device or address\s*$/.test(String(e.stderr)))throw Error('The local amplifier did not answer');
   text=e.stdout;
  }
  return parseOutputVolume(text);
 }
 async function analogRead(){
  // Absent or unverifiable: the split stays off and only the digital volume is ever written, as before 3.30.11.
  try{return parseAnalogGain(await run('/usr/bin/amixer',['-c','LouderRaspberry','cget',"name=Analog Gain"],{timeout:2000}));}
  catch(e){try{return typeof e?.stdout==='string'?parseAnalogGain(e.stdout):null;}catch{return null;}}
 }
 const totalOf=({digital,analog})=>digital===0?0:Math.max(0,digital-(analog===null?0:analogCut(analog)));
 async function raw(){hw={digital:await digitalRead(),analog:await analogRead()};lastRaw=totalOf(hw);return lastRaw;}
 const planFor=level=>{const split=hw.analog===null?{digital:level,cut:0}:outputSplit(level,analogCut(hw.analog));return {digital:split.digital,analog:hw.analog===null?null:analogRange.max-2*split.cut};};
 const settled=level=>{const plan=planFor(level);return plan.digital===hw.digital&&(plan.analog===null||plan.analog===hw.analog);};
 const cset=(name,value)=>run('/usr/bin/amixer',['-q','-c','LouderRaspberry','--','cset','name='+name,String(value)],{timeout:2000});
 /** Moves to `plan` without ever being louder than both the start and the end: the write that lowers the level goes first.
  * The amplifier ramps its digital volume, so the analog write waits a moment after a digital decrease. */
 async function apply(plan){
  const digital=plan.digital!==hw.digital,analog=plan.analog!==null&&plan.analog!==hw.analog;
  // Quiet cset avoids the unrelated broken TLV dump. Always read the integers back.
  if(digital&&analog&&plan.digital<hw.digital){await cset('Digital Volume',plan.digital);await sleep(40);await cset('Analog Gain',plan.analog);}
  else if(digital&&analog){await cset('Analog Gain',plan.analog);await sleep(40);await cset('Digital Volume',plan.digital);}
  else if(digital)await cset('Digital Volume',plan.digital);
  else if(analog)await cset('Analog Gain',plan.analog);
  const before=hw.analog;await raw();
  if(hw.digital!==plan.digital||plan.analog!==null&&hw.analog!==plan.analog||before!==null&&hw.analog===null)throw Error('The local amplifier did not confirm the requested volume');
 }
 const setRaw=value=>apply(planFor(value));
 const soft=s=>s.muted&&Number.isInteger(s.muteLevel);
 const requestedRaw=s=>s.muted?(soft(s)?outputRaw(Math.min(s.value,s.muteLevel)):0):outputRaw(s.value);
 const view=current=>{
  const matches=current===requestedRaw(saved),userMute=matches&&soft(saved);
  return {supported:true,softMuteSupported:true,sessionId,value:matches?(userMute?Math.min(saved.value,saved.muteLevel):saved.value):outputPercent(current),muted:current===0||matches&&saved.muted,raw:current,...(hw.analog!==null?{analogCutDb:(analogRange.max-hw.analog)/2}:{}),limit:lastLimit,source:'local-amplifier',...(userMute?{restoreValue:saved.value,muteLevel:saved.muteLevel}:{})};
 };
 return {
  get:()=>exclusive(async()=>view(await raw())),
  /** Before an install or rollback: the whole attenuation back in the digital volume (Analog Gain 0 dB), equally loud,
   * so software without the split never inherits a lowered analog stage. The next restore splits again. */
  neutral:()=>exclusive(async()=>{
   const current=await raw();
   if(hw.analog!==null&&hw.analog!==analogRange.max)await apply({digital:current,analog:analogRange.max});
   return view(current);
  }),
  restore:()=>exclusive(async()=>{
   const current=await raw();let ceiling;try{ceiling=await limit();}catch{ceiling=40;}
   if(!Number.isInteger(ceiling)||ceiling<0||ceiling>100)ceiling=40;
   lastLimit=ceiling;const value=Math.min(saved.value,ceiling),next={...saved,value},requested=requestedRaw(next);
   if(current!==requested||!settled(requested)){await setRaw(requested);lastWrite=clock();}
   saved=next;write(path,saved);return view(requested);
  }),
  set:args=>{
   const quiet=args.muted===true||args.value===0;
   if(!quiet&&args.sessionId!==undefined&&args.sessionId!==sessionId)return Promise.reject(Error('The local amplifier restarted. Adjust its current volume again.'));
   if(quiet)quietEpoch++;
   const epoch=quietEpoch,intent=++intentEpoch;
   return exclusive(async()=>{
   if(!quiet&&args.sessionId!==undefined&&args.sessionId!==sessionId)throw Error('The local amplifier restarted. Adjust its current volume again.');
   if(!quiet&&epoch!==quietEpoch&&lastRaw!==null)return view(lastRaw);
   const current=await raw(),knownLevel=current===requestedRaw(saved);
   let value=args.value??(knownLevel?saved.value:outputPercent(current)),muted=args.muted??(current===0&&saved.muted&&args.value!==0),muteLevel;
   if(args.muted===true&&args.muteLevel!==undefined){value=knownLevel?saved.value:outputPercent(current);muteLevel=Math.min(outputPercent(current),args.muteLevel);}
   else if(muted&&args.muted===undefined&&soft(saved))muteLevel=saved.muteLevel;
   const next={schema:1,value,muted,...(muteLevel!==undefined?{muteLevel}:{})};
   // Reducing or muting must work even when status/configuration cannot be read.
   // A bad/non-responsive configuration cannot grant a louder setting.
   const requested=requestedRaw(next);
   if(requested>current){
    let ceiling;try{ceiling=await limit();}catch{ceiling=lastLimit;}
    if(!Number.isInteger(ceiling)||ceiling<0||ceiling>100)ceiling=lastLimit;
    lastLimit=ceiling;
    if(value>ceiling)throw Error('Volume exceeds the saved TuneBox limit');
   }
   if(!quiet&&requested!==current)await sleep(Math.max(0,120-(clock()-lastWrite)));
   if(!quiet&&epoch!==quietEpoch)return view(current);
   if(muteLevel!==undefined&&requested<current){
    // User attenuation fades; safety mute without muteLevel remains immediate.
    // New input cancels the fade before its next write; the local lane stays usable.
    const steps=Math.min(16,Math.max(1,Math.ceil((current-requested)/4))),started=clock();
    for(let i=1;i<=steps;i++){
     const wait=started+muteFadeMs*i/steps-clock();if(wait>0)await sleep(wait);
     if(intent!==intentEpoch)return view(lastRaw??current);
     await setRaw(Math.min(outputRange.unity,Math.round(current+(requested-current)*i/steps)));lastWrite=clock();
    }
   }else if(requested!==current){await setRaw(requested);lastWrite=clock();}
   // Persist only after the hardware confirms it. Never write the EQ/channel gains.
   saved=next;write(path,saved);
   return view(requested);
  });}
 };
}
