import {useEffect,useRef,useState} from 'react';
import {useAudioMeasurement} from './AudioVisualizer.jsx';
import {FrameCadence,RetroSignal} from '../shared/retro-effects.js';
import {BarCounter} from '../shared/beat-bar.js';
import {tempoMemory} from '../shared/tempo-lock.js';
import {playbackDiscontinuity,visualizerDelay} from '../shared/presentation-timing.js';
import {barsBusy} from './bar-priority.js';

/** Remembered tempo per track, kept in this browser only (a convenience: without it the tempo is measured again). */
let memory=null;
export const rememberedTempo=()=>{if(!memory){let storage=null;try{storage=window.localStorage;}catch{}memory=tempoMemory(storage);}return memory;};

/**
 * 3.29.6: one beat source for the beat looks (pulse ring, count lights, breathing light, light organ). One PCM
 * connection, one locked tempo per song (3.29.5), one bar counter and one drawing loop at most 30 frames a second, paused
 * while a bar slides. Each look subscribes and changes only transform, opacity or a CSS variable on its own nodes: no
 * React render per beat. Real PCM only: without the audio measurement the looks stay still (no invented beats).
 */
export function useBeatSource({active,playing,timing,timeline,lowPower=false}){
 const hub=useRef(null),signal=useRef(null),counter=useRef(null),point=useRef(null);
 if(!hub.current){const listeners=new Set();hub.current={listeners,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},emit(value){listeners.forEach(fn=>fn(value));}};}
 if(!signal.current)signal.current=new RetroSignal(rememberedTempo());
 if(!counter.current)counter.current=new BarCounter();
 const [state,setState]=useState({live:false,bpm:null});
 const {audio,frames}=useAudioMeasurement(active&&playing,{spectrum:true});
 // The drawing loop only runs while real PCM arrives: without the measurement there is nothing to follow.
 const measured=['pcm','silence'].includes(audio?.status)&&audio?.enabled!==false;
 const track=timeline?.queue?.[timeline?.index||0];
 const key=JSON.stringify([timeline?.playerId,timeline?.queueId,track?.mediaKey||track?.id,track?.title,track?.artist,visualizerDelay(timing)]);
 const trackKey=track?JSON.stringify([track.mediaKey||track.id||'',track.title||'',track.artist||'']):null;
 const options=useRef(null);options.current={timing,key,trackKey};
 useEffect(()=>{const next={key,playing,position:timeline?.position,observedAt:timeline?.observedAt};
  if(playbackDiscontinuity(point.current,next)){signal.current.setTrack(trackKey);signal.current.clear();counter.current.reset();}point.current=next;},[key,playing,timeline?.position,timeline?.observedAt]);
 useEffect(()=>{
  if(!active||!playing||!measured){hub.current.emit({live:false,beat:false,bass:0,mid:0,high:0,bpm:null,bar:null,idle:true});setState(s=>s.live||s.bpm?{live:false,bpm:null}:s);return;}
  let raf=0,shown={live:false,bpm:null},blocked=frames.get()?.measurement?.capturedAt;const cadence=new FrameCadence(lowPower?20:30);
  signal.current.clear();
  const receive=value=>{const stamp=value?.measurement?.capturedAt;if(stamp!==undefined&&stamp===blocked)return;blocked=null;signal.current.setTrack(options.current.trackKey);signal.current.push(value,performance.now(),options.current.key);};
  const unsubscribe=frames.subscribe(receive);
  const frame=now=>{
   raf=requestAnimationFrame(frame);if(barsBusy(now)||!cadence.due(now))return;
   const value=signal.current.sample(now,options.current.timing),bpm=value.bpm||null;
   const bar=value.beat&&Number.isFinite(value.index)?counter.current.beat(value.index,value.bass):null;
   hub.current.emit({...value,bpm,bar,period:bpm?60000/bpm:null});
   if(value.live!==shown.live||bpm!==shown.bpm){shown={live:!!value.live,bpm};setState(shown);}
  };
  const start=()=>{cancelAnimationFrame(raf);raf=document.hidden?0:requestAnimationFrame(frame);};
  const visibility=()=>{signal.current.clear();start();};
  start();document.addEventListener('visibilitychange',visibility);
  return()=>{cancelAnimationFrame(raf);unsubscribe();signal.current.clear();document.removeEventListener('visibilitychange',visibility);};
 },[active,playing,measured,frames,lowPower]);
 const live=active&&playing&&measured;
 return {source:hub.current,live:live&&state.live,measuring:live,bpm:live?state.bpm:null};
}
