import React,{useRef,useState} from 'react';
import {Modal} from './Modal.jsx';
import {Icon} from './Icon.jsx';
import {tr} from '../shared/i18n.js';
import {useDeviceUpdates} from './DeviceUpdates.jsx';
import {radioMemory,radioStarted} from '../shared/radio.js';
// 3.20: one memory for every radio button, kept across page changes and reloads.
const storeKey='tunebox.radio';
let remembered=(()=>{try{const v=JSON.parse(localStorage.getItem(storeKey)||'null');return v&&typeof v.queueId==='string'&&Array.isArray(v.ids)?v:null;}catch{return null;}})();
function remember(memory){if(memory===remembered)return;remembered=memory;try{memory?localStorage.setItem(storeKey,JSON.stringify(memory)):localStorage.removeItem(storeKey);}catch{}}

/** Whether track radio is on for this snapshot, and the song it started from. Shared by the footer switch and the
 * Now Playing label. */
export function useTrackRadio(playback){
 const state=radioMemory(remembered,playback);remember(state.memory);
 // 3.22: right after starting, Music Assistant may still be fetching similar songs: nothing waits after the current one.
 const waiting=Number.isInteger(playback?.upcoming)?playback.upcoming:Math.max(0,(playback?.queue?.length||0)-1-(playback?.index||0));
 return {on:state.on,seed:playback?.radioSeed||state.memory?.seed||null,filling:state.on&&waiting===0};
}
/** Whether track radio is on, without a hook (for code that only reads it). */
export function trackRadioOn(playback){return radioMemory(remembered,playback).on;}
export function TrackRadioBadge({playback}){
 const {on,seed,filling}=useTrackRadio(playback);
 if(!on)return null;
 return <p className="track-radio-badge" role="status" data-loading={filling||undefined}><Icon name="track-radio" size={18}/><b>{tr('Track radio')}</b>{filling?<span className="track-radio-dots">{tr('Finding similar songs')}</span>:seed&&<span>{tr('from {song}').replace('{song}',seed)}</span>}</p>;
}

/** 3.21: Track radio is a mode, not a one-off playlist. One tap starts it: the current song keeps playing and
 * Music Assistant fills the queue after it with similar songs. Only waiting songs need a confirmation. While it is
 * on, the switch stays lit; since 3.26 a tap stops it. */
export function SongRadio({snapshot,offline,onSnapshot,variant}){
 const [panel,setPanel]=useState(null),[pending,setPending]=useState(false),[error,setError]=useState(''),[,setTick]=useState(0),busy=useRef(false),updates=useDeviceUpdates();
 const track=snapshot.playback?.queue?.[snapshot.playback?.index||0];
 const available=!offline&&snapshot.mode==='music-assistant'&&snapshot.musicAssistant?.connected&&track?.mediaKey;
 const {on:radioOn,seed,filling}=useTrackRadio(snapshot.playback),loading=pending||filling;
 async function start(confirmReplace=false){
  if(busy.current||!track?.mediaKey)return;busy.current=true;setPending(true);setError('');
  const from={key:track.mediaKey,title:track.title};
  try{const r=await fetch('/api/library/radio',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':updates.info?.controlToken||''},body:JSON.stringify({mediaKey:from.key,confirmReplace}),signal:AbortSignal.timeout(15000)});const v=await r.json();
   if(!r.ok){if(v.code==='queue-not-empty'){setPanel({kind:'replace',title:from.title,upcoming:v.upcoming});return;}throw Error(v.error||'Radio could not start.');}
   const memory=radioStarted(v?.playback?.queueId?v.playback:snapshot.playback);remember(memory&&{...memory,seed:from.title});setTick(n=>n+1);onSnapshot?.(v);setPanel(null);
  }catch(e){setError(e.name==='TimeoutError'?'The request timed out. Check the queue before trying again.':e.message);setPanel(p=>p||{kind:'error'});}
  finally{setPending(false);busy.current=false;}
 }
 // 3.26: a tap on the lit switch stops track radio; the current song keeps playing (owner, 2 December 2026).
 async function stop(){
  if(busy.current||!track?.mediaKey)return;busy.current=true;setPending(true);setError('');
  try{const r=await fetch('/api/library/radio/stop',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':updates.info?.controlToken||''},body:JSON.stringify({mediaKey:track.mediaKey}),signal:AbortSignal.timeout(15000)});const v=await r.json();
   if(!r.ok)throw Error(v.error||'Track radio could not stop.');remember(null);setTick(n=>n+1);onSnapshot?.(v);
  }catch(e){setError(e.name==='TimeoutError'?'The request timed out. Check the queue before trying again.':e.message);setPanel({kind:'error'});}
  finally{setPending(false);busy.current=false;}
 }
 const tap=()=>{if(pending)return;if(radioOn)stop();else start(false);};
 const label=tr(radioOn?'Stop track radio':'Start track radio');
 const trigger=variant==='footer'?(available||radioOn?<button className="m2-radio" data-on={radioOn||pending||undefined} data-loading={loading||undefined} aria-label={label} aria-pressed={radioOn} aria-busy={loading||undefined} title={label} disabled={!available&&!radioOn} onClick={tap}>
   <span className="track-radio-icon" aria-hidden="true"><Icon name="track-radio" size={26}/></span>{(radioOn||pending)&&<span className="track-radio-label">{tr(pending&&radioOn?'Stopping…':loading?'Finding songs':'Track radio')}</span>}</button>:null)
  :<button className="song-radio" data-on={radioOn||undefined} aria-pressed={radioOn} disabled={!available||pending} aria-busy={pending||undefined} onClick={tap}><Icon name="track-radio" size={26}/>{tr(radioOn?'Stop track radio':'Start track radio')}</button>;
 return <>{trigger}{panel&&<Modal className="track-radio-dialog" label="Track radio" onCancel={()=>!pending&&setPanel(null)}>
  <header className="track-radio-head"><span className="track-radio-icon" data-on={radioOn||undefined}><Icon name="track-radio" size={40}/></span><div><h3>{tr('Track radio')}</h3>
   {panel.kind==='replace'&&<p>{panel.title}</p>}</div></header>
  {panel.kind==='replace'&&<p role="alert">{tr('Songs are waiting in the queue. Track radio replaces them; the current song keeps playing.')}</p>}
  {error&&<p role="alert">{tr(error)}</p>}
  <div className="track-radio-actions">
   {panel.kind==='replace'&&<button className="track-radio-primary" disabled={pending} aria-busy={pending||undefined} onClick={()=>start(true)}>{pending&&<span className="busy-spinner" aria-hidden="true"/>}{tr(pending?'Starting track radio…':'Replace and start track radio')}</button>}
   {panel.kind==='error'&&available&&<button disabled={pending} onClick={()=>start(false)}>{tr('Try again')}</button>}
   <button disabled={pending} onClick={()=>setPanel(null)}>{tr(panel.kind==='replace'?'Cancel':'Close')}</button>
  </div>
 </Modal>}</>;
}
