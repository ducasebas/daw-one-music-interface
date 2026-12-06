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
 const sessionId=randomUUID();let tail=Promise.resolve(),saved=read(path,{}),lastLimit=40,quietEpoch=0,intentEpoch=0,lastRaw=null,lastWrite=-Infinity;
 const valid=s=>s?.schema===1&&Number.isInteger(s.value)&&s.value>=0&&s.value<=100&&typeof s.muted==='boolean'&&(s.muteLevel===undefined||Number.isInteger(s.muteLevel)&&s.muteLevel>=0&&s.muteLevel<=10);
 if(!valid(saved))saved={schema:1,value:0,muted:false};
 const exclusive=fn=>{const job=tail.catch(()=>{}).then(fn);tail=job.catch(()=>{});return job;};
 async function raw(){
  let text;
  try{text=await run('/usr/bin/amixer',['-c','LouderRaspberry','cget',"name=Digital Volume"],{timeout:2000});}
  catch(e){
   // amixer prints the real integer, then may fail while asking for absent TLV metadata.
   // Accept only this targeted read, this exact warning and a fully validated control.
   if(typeof e.stdout!=='string'||!/^amixer: Control [^\r\n]+ element TLV read error: No such device or address\s*$/.test(String(e.stderr)))throw Error('The local amplifier did not answer');
   text=e.stdout;
  }
  lastRaw=parseOutputVolume(text);return lastRaw;
 }
 const soft=s=>s.muted&&Number.isInteger(s.muteLevel);
 const requestedRaw=s=>s.muted?(soft(s)?outputRaw(Math.min(s.value,s.muteLevel)):0):outputRaw(s.value);
 const view=current=>{
  const matches=current===requestedRaw(saved),userMute=matches&&soft(saved);
  return {supported:true,softMuteSupported:true,sessionId,value:matches?(userMute?Math.min(saved.value,saved.muteLevel):saved.value):outputPercent(current),muted:current===0||matches&&saved.muted,raw:current,limit:lastLimit,source:'local-amplifier',...(userMute?{restoreValue:saved.value,muteLevel:saved.muteLevel}:{})};
 };
 async function setRaw(value){
  // Quiet cset avoids the unrelated broken TLV dump. Always read the integer back.
  await run('/usr/bin/amixer',['-q','-c','LouderRaspberry','--','cset','name=Digital Volume',String(value)],{timeout:2000});
  if(await raw()!==value)throw Error('The local amplifier did not confirm the requested volume');
 }
 return {
  get:()=>exclusive(async()=>view(await raw())),
  restore:()=>exclusive(async()=>{
   const current=await raw();let ceiling;try{ceiling=await limit();}catch{ceiling=40;}
   if(!Number.isInteger(ceiling)||ceiling<0||ceiling>100)ceiling=40;
   lastLimit=ceiling;const value=Math.min(saved.value,ceiling),next={...saved,value},requested=requestedRaw(next);
   if(current!==requested){await setRaw(requested);lastWrite=clock();}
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
