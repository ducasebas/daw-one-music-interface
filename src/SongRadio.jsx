import React,{useEffect,useRef,useState} from 'react';
import {Modal} from './Modal.jsx';
import {Icon} from './Icon.jsx';
import {tr} from '../shared/i18n.js';
import {useDeviceUpdates} from './DeviceUpdates.jsx';
export function SongRadio({snapshot,offline,onSnapshot,variant}){
 const [open,setOpen]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState(''),[replace,setReplace]=useState(false),seed=useRef(null),busy=useRef(false),updates=useDeviceUpdates();
 const track=snapshot.playback?.queue?.[snapshot.playback?.index||0];
 const available=!offline&&snapshot.mode==='music-assistant'&&snapshot.musicAssistant?.connected&&track?.mediaKey;
 // 3.19: the footer icon stays highlighted while radio mode is on. Music Assistant reports it through the
 // queue's radio source; older versions report nothing, so then a radio started here counts until the queue changes.
 const queueId=snapshot.playback?.queueId||null,[started,setStarted]=useState(null);
 useEffect(()=>{if(started&&started!==queueId)setStarted(null);},[queueId,started]);
 const radioOn=snapshot.playback?.radio===true||snapshot.playback?.radio==null&&!!started&&started===queueId;
 async function start(){
  if(busy.current)return;busy.current=true;setPending(true);setError('');
  try{const r=await fetch('/api/library/radio',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':updates.info?.controlToken||''},body:JSON.stringify({mediaKey:seed.current?.key,confirmReplace:replace}),signal:AbortSignal.timeout(15000)});const v=await r.json();
   if(!r.ok){if(v.code==='queue-not-empty'){setReplace(true);return;}throw Error(v.error||'Radio could not start.');}
   onSnapshot?.(v);setStarted(v?.playback?.queueId||queueId);setOpen(false);
  }catch(e){setError(e.name==='TimeoutError'?'The request timed out. Check the queue before trying again.':e.message);}finally{setPending(false);busy.current=false;}
 }
 const openDialog=()=>{seed.current={key:track.mediaKey,title:track.title};setReplace(false);setError('');setOpen(true);};
 // 3.17.6: on the wall the radio is one footer icon next to Keep playing, shown only when Music Assistant can start it.
 const trigger=variant==='footer'?(available?<button className="m2-radio" aria-label={tr('Start song radio')} aria-pressed={radioOn} title={tr(radioOn?'Song radio is on':'Start song radio')} onClick={openDialog}><Icon name="radio"/></button>:null)
  :<button className="song-radio" disabled={!available} onClick={openDialog}><Icon name="radio" size={26}/>{tr('Start song radio')}</button>;
 return <>{trigger}{open&&<Modal label="Start song radio" onCancel={()=>!pending&&setOpen(false)}><h3>{seed.current?.title}</h3><p>{tr('Music Assistant builds a mix from this song. Your music provider must support similar tracks.')}</p><p>{tr('This changes the selected room or group queue. Current volume limits still apply.')}</p>{replace&&<p role="alert">{tr('Music is waiting in the queue. Starting radio will replace it.')}</p>}{error&&<p role="alert">{tr(error)}</p>}<button disabled={pending} onClick={start} aria-busy={pending}>{pending&&<span className="busy-spinner" aria-hidden="true"/>}{tr(pending?'Starting radio…':replace?'Replace queue and start radio':'Start radio')}</button><button disabled={pending} onClick={()=>setOpen(false)}>{tr('Cancel')}</button></Modal>}</>;
}
