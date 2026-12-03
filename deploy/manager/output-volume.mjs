import {randomUUID} from 'node:crypto';
import {atomicJson,readJson} from './io.mjs';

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
 const sessionId=randomUUID();let tail=Promise.resolve(),saved=read(path,{}),lastLimit=40,quietEpoch=0,lastRaw=null,lastWrite=-Infinity;
 const valid=s=>s?.schema===1&&Number.isInteger(s.value)&&s.value>=0&&s.value<=100&&typeof s.muted==='boolean';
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
 const view=current=>({supported:true,sessionId,value:current===(saved.muted?0:outputRaw(saved.value))?saved.value:outputPercent(current),muted:current===0,raw:current,limit:lastLimit,source:'local-amplifier'});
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
   lastLimit=ceiling;const value=Math.min(saved.value,ceiling),requested=saved.muted?0:outputRaw(value);
   if(current!==requested){await setRaw(requested);lastWrite=clock();}
   saved={schema:1,value,muted:saved.muted};write(path,saved);return view(requested);
  }),
  set:args=>{
   const quiet=args.muted===true||args.value===0;if(quiet)quietEpoch++;
   const epoch=quietEpoch;
   return exclusive(async()=>{
   if(!quiet&&args.sessionId!==undefined&&args.sessionId!==sessionId)throw Error('The local amplifier restarted. Adjust its current volume again.');
   if(!quiet&&epoch!==quietEpoch&&lastRaw!==null)return view(lastRaw);
   const current=await raw();let value=args.value??(current===0&&saved.muted?saved.value:outputPercent(current)),muted=args.muted??(current===0&&saved.muted&&args.value!==0);
   // Reducing or muting must work even when status/configuration cannot be read.
   // A bad/non-responsive configuration cannot grant a louder setting.
   const requested=muted?0:outputRaw(value);
   if(requested>current){
    let ceiling;try{ceiling=await limit();}catch{ceiling=lastLimit;}
    if(!Number.isInteger(ceiling)||ceiling<0||ceiling>100)ceiling=lastLimit;
    lastLimit=ceiling;
    if(value>ceiling)throw Error('Volume exceeds the saved TuneBox limit');
   }
   if(!quiet&&requested!==current)await sleep(Math.max(0,120-(clock()-lastWrite)));
   if(!quiet&&epoch!==quietEpoch)return view(current);
   if(requested!==current){await setRaw(requested);lastWrite=clock();}
   // Persist only after the hardware confirms it. Never write the EQ/channel gains.
   saved={schema:1,value,muted};write(path,saved);
   return view(requested);
  });}
 };
}
