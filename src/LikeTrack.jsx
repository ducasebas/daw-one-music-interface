import React,{useEffect,useRef,useState} from 'react';
import {Icon} from './Icon.jsx';
import {tr} from '../shared/i18n.js';
import './like-track.css';

const labels={saved:'Saved',pending:'Saving…',no_match:'Recording not found',ambiguous:'Recording is ambiguous',authentication_required:'Sign in again',unavailable:'Account unavailable',timeout:'Save not confirmed',not_confirmed:'Save not confirmed',failed:'Save failed'};

/** Status arrives with the ordinary snapshot: no new poller or media command. */
export function LikeTrack({snapshot,controlToken,offline,inRow=false}){
 const value=snapshot.musicLikes,identity=value?.key||'',scope=JSON.stringify(snapshot.controlTarget||null);
 const [waiting,setWaiting]=useState(false),[error,setError]=useState('');
 const active=useRef(null),request=useRef(null);
 active.current=identity+scope;
 useEffect(()=>{setWaiting(false);setError('');return()=>request.current?.abort();},[identity,scope]);
 useEffect(()=>{if(value?.state!=='ready')setWaiting(false);},[value?.state]);
 useEffect(()=>{if(!waiting)return;const timer=setTimeout(()=>{setWaiting(false);setError('Save not confirmed');},25000);return()=>clearTimeout(timer);},[waiting]);
 if(!value?.available||!identity||snapshot.sources?.active&&snapshot.sources.active!=='music-assistant')return null;
 const pending=waiting||value.state==='pending',saved=value.state==='liked';
 async function like(){
  if(pending||saved)return;
  const owner=identity+scope;request.current?.abort();const controller=new AbortController();request.current=controller;
  setWaiting(true);setError('');
  try{
   const response=await fetch('/api/music/like',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':controlToken||''},body:JSON.stringify({key:identity,target:snapshot.controlTarget}),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Save failed');
   if(active.current!==owner)return;
  }catch(e){if(e.name!=='AbortError'&&active.current===owner){setError(e.name==='TimeoutError'?'Save not confirmed':e.message||'Save failed');setWaiting(false);}}
 }
 const details=(value.accounts||[]).map(a=>({spotify:'Spotify',tidal:'Tidal'}[a.domain]||tr('Music'))+': '+tr(labels[a.state]||'Save not confirmed')).join(' · ');
 // 3.30.12 (owner, 2 January 2027: "Hartje bij now playing veel te klein en niet in stijl van de andere knoppen"):
 // the heart is the first button in the row under the seek bar, with the same size and shape as video, visualizer and share.
 const button=<button className="np-like-button m2-like-toggle" aria-label={tr(saved?'Song liked in linked accounts':'Like this song')} aria-pressed={saved} aria-busy={pending} data-state={value.state} disabled={offline||!controlToken||!snapshot.musicAssistant?.controlEnabled||pending||saved} title={tr('Save to linked Spotify and Tidal accounts')} onClick={like}><Icon name="heart" size={30}/></button>;
 const status=(pending||error||['partial','error','interrupted'].includes(value.state))&&<small className="np-like-status" role="status">{pending?tr('Saving…'):error?tr(error):details||tr('Save not confirmed')}</small>;
 return inRow?<>{button}{status}</>:<span className="np-like">{button}{status}</span>;
}
