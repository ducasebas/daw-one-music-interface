import React,{useEffect,useRef,useState} from 'react';
import {tr} from '../shared/i18n.js';
import {useAudioMeasurement} from './AudioVisualizer.jsx';
import {effectStyle,effectStyles} from '../shared/visual-effects.js';
import {FrameCadence,RetroSignal,retroBudget} from '../shared/retro-effects.js';
import {barsBusy} from './bar-priority.js';
import {tempoMemory} from '../shared/tempo-lock.js';
import {playbackDiscontinuity,visualizerDelay} from '../shared/presentation-timing.js';
import {createRetroScene} from './retro-scene.js';
import './retro-effects.css';

/** Remembered tempo per track, kept in this browser only (a convenience: without it the tempo is measured again). */
let memory=null;
const rememberedTempo=()=>{if(!memory){let storage=null;try{storage=window.localStorage;}catch{}memory=tempoMemory(storage);}return memory;};
/** One bounded canvas outside React's playback clock. Real PCM only; missing
 * capture never becomes a fictional beat or an automatic measurement opt-in. */
export function VisualEffects({genres,active=true,playing=true,lowPower=false,legacy=false,reduced=false,timing,timeline}){
 const canvas=useRef(null),style=effectStyle(genres),options=useRef(null),signal=useRef(null),point=useRef(null);
 if(!signal.current)signal.current=new RetroSignal(rememberedTempo());
 const [systemReduced,setSystemReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),[bpm,setBpm]=useState(null);
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setSystemReduced(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
 const calm=reduced||systemReduced;
 const {audio,frames}=useAudioMeasurement(active&&playing&&!calm,{spectrum:true});
 const track=timeline?.queue?.[timeline?.index||0],key=JSON.stringify([timeline?.playerId,timeline?.queueId,track?.mediaKey||track?.id,track?.title,track?.artist,visualizerDelay(timing)]);
 const trackKey=track?JSON.stringify([track.mediaKey||track.id||'',track.title||'',track.artist||'']):null;
 options.current={hues:effectStyles[style].hues,timing,key,trackKey};
 useEffect(()=>{const next={key,playing,position:timeline?.position,observedAt:timeline?.observedAt};if(playbackDiscontinuity(point.current,next)){signal.current.setTrack(trackKey);signal.current.clear();setBpm(signal.current.shownBpm());}point.current=next;},[key,playing,timeline?.position,timeline?.observedAt]);
 useEffect(()=>{
  const el=canvas.current;if(!el||!active)return;
  const budget=retroBudget({lowPower,legacy,reduced:calm}),scene=createRetroScene(el,budget);if(!scene)return;
  let raf=0,last=0,shownBpm=null,blockedStamp=frames.get()?.measurement?.capturedAt;
  signal.current.clear();setBpm(signal.current.shownBpm());
  const resize=()=>{const r=el.getBoundingClientRect();scene.resize(r.width,r.height);if(!playing||calm)paint(performance.now());};resize();const observer=new ResizeObserver(resize);observer.observe(el);
  const receive=value=>{const stamp=value?.measurement?.capturedAt;if(stamp!==undefined&&stamp===blockedStamp)return;blockedStamp=null;signal.current.setTrack(options.current.trackKey);signal.current.push(value,performance.now(),options.current.key);};
  const unsubscribe=frames.subscribe(receive),cadence=new FrameCadence(budget.fps||1);
  function paint(now){const value=signal.current.sample(now,options.current.timing);scene.draw(last?now-last:16,value,options.current.hues,calm||!playing);last=now;if(value.bpm!==shownBpm){shownBpm=value.bpm;setBpm(value.bpm);}const stamp=String(signal.current.lastStamp??'');if(el.dataset.capturedAt!==stamp)el.dataset.capturedAt=stamp;}
  const draw=now=>{raf=requestAnimationFrame(draw);if(!barsBusy(now)&&cadence.due(now))paint(now);};
  const start=()=>{if(!document.hidden){paint(performance.now());if(playing&&budget.fps)raf=requestAnimationFrame(draw);}};
  const visibility=()=>{cancelAnimationFrame(raf);raf=0;last=0;cadence.next=0;signal.current.clear();setBpm(signal.current.shownBpm());el.dataset.running=String(playing&&budget.fps>0&&!document.hidden);if(!document.hidden)start();};
  el.dataset.running=String(playing&&budget.fps>0&&!document.hidden);start();document.addEventListener('visibilitychange',visibility);
  return()=>{el.dataset.running='false';cancelAnimationFrame(raf);observer.disconnect();unsubscribe();signal.current.clear();document.removeEventListener('visibilitychange',visibility);};
 },[active,playing,frames,lowPower,legacy,calm]);
 const live=active&&playing&&!calm&&['pcm','silence'].includes(audio?.status)&&audio?.enabled!==false;
 return <div className="visual-effects" data-style={style} data-live={live||undefined} aria-hidden="true"><canvas ref={canvas}/><span className="visual-effects-label">{tr('Retro ride')}{live&&bpm?` · ${bpm} BPM`:live&&playing?<em>{' · '+tr('measuring tempo…')}</em>:''}{playing&&!calm&&!live&&<em>{' · '+tr('Calm animation · beats need the audio measurement')}</em>}</span></div>;
}
