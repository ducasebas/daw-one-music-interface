import React,{useEffect,useRef,useState} from 'react';
import {tr,translateFormat} from '../shared/i18n.js';
import {startupJoinTargets,roomLeader} from '../shared/multiroom.js';
import {Modal} from './Modal.jsx';
import {Icon} from './Icon.jsx';

/**
 * 3.29.1 (owner, 13 December 2026): TuneBox said "join this room to play along" but offered no way to do it, so it
 * controlled the playing room while staying silent. This button asks once, with the same checks as the start-up
 * question (idle TuneBox, compatible playing leader, local volume within its limit, unlocked), then adds this TuneBox
 * to that group through the existing confirmed `join` action. The playing room stays the leader with its own volume.
 */
export function PlayAlong({controlToken,onSnapshot,onRooms,onUnlock,onJoined,className}){
 const [open,setOpen]=useState(false),[data,setData]=useState(null),[pending,setPending]=useState(false),[error,setError]=useState('');
 const joining=useRef(false),latest=useRef(null);latest.current=data;
 useEffect(()=>{
  if(!open){setData(null);setError('');return;}
  let live=true,timer;
  const read=async()=>{
   if(!joining.current){try{const r=await fetch('/api/rooms',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error();const value=await r.json();if(live)setData(value);}catch{if(live)setData(old=>old?{...old,stale:true}:{stale:true,rooms:[]});}}
   if(live)timer=setTimeout(read,3000);
  };
  read();return()=>{live=false;clearTimeout(timer);};
 },[open]);
 const leader=data?.rooms?.length?roomLeader(data.rooms,data.selectedId):null;
 const target=data?.rooms?.length?startupJoinTargets(data).find(p=>p.id===leader?.id):null;
 const local=data?.rooms?.find(p=>p.id===data.localId);
 // 3.29.11 (owner, 18 December 2026: "tunebox is playing its own music. stop it first then play along. doe dat
 // automatisch, nu blijft het stil"): when the only thing in the way is TuneBox's own music, joining pauses it first
 // (the existing confirmed `pause`), then joins with the fresh room state. Everything else still has to be idle.
 const ownMusic=!target&&!!local&&local.state==='playing'&&!local.parentId&&!local.members?.length&&data?.controlEnabled;
 const afterStop=ownMusic&&leader&&leader.id!==local.id?startupJoinTargets({...data,rooms:data.rooms.map(p=>p.id===local.id?{...p,state:'paused'}:p)}).find(p=>p.id===leader.id):null;
 const choice=target||afterStop;
 const volumeReady=Number.isFinite(local?.volume)&&local.volume<=(data?.localLimit??data?.limit);
 const reason=!data||data.stale&&!data.rooms?.length?null:choice?null:
  !data.controlEnabled?tr('Read-only. Enable Music Assistant control in connection settings.'):
  local&&(local.parentId||local.members?.length)?tr('TuneBox is in another group. Leave that group in Rooms first.'):
  afterStop?null:
  local?.state==='playing'?tr('TuneBox is playing its own music. Stop it first, then play along.'):
  leader&&leader.state!=='playing'?translateFormat('Nothing is playing in {room}. Start the music there first.',{room:leader.name}):
  tr('Playing along is not possible right now. Check Rooms.');
 async function join(){
  let value=latest.current;const goal=choice;if(!goal||joining.current||!controlToken)return;
  joining.current=true;setPending(true);setError('');let failure='Joining could not be confirmed. Check Rooms before trying again.';
  try{
   if(!target){
    failure='TuneBox could not stop its own music. Check Rooms before trying again.';
    const stop=await fetch('/api/rooms',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':controlToken},body:JSON.stringify({action:'pause',playerId:value.localId,revision:value.revision,confirmed:true}),signal:AbortSignal.timeout(30000)});
    const stopped=await stop.json().catch(()=>({}));
    if(stopped.rooms)setData(stopped.rooms);
    if(!stop.ok){if(stop.status===423)setData(old=>({...old,locked:true}));if(typeof stopped.error==='string')failure=stopped.error;throw Error(failure);}
    value=stopped.rooms;failure='Joining could not be confirmed. Check Rooms before trying again.';
    if(!startupJoinTargets(value).some(p=>p.id===goal.id))throw Error(failure);
   }
   const r=await fetch('/api/rooms',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':controlToken},body:JSON.stringify({action:'join',playerId:value.localId,targetId:goal.id,revision:value.revision,confirmed:true}),signal:AbortSignal.timeout(30000)});
   const result=await r.json().catch(()=>({}));
   if(!r.ok){if(result.rooms)setData(result.rooms);if(r.status===423)setData(old=>({...old,locked:true}));if(typeof result.error==='string')failure=result.error;throw Error(failure);}
   if(result.snapshot)onSnapshot?.(result.snapshot);setOpen(false);onJoined?.();
  }catch(e){setError(e?.message||failure);}
  finally{joining.current=false;setPending(false);}
 }
 return <>
  <button type="button" className={className||'play-along'} data-primary="true" onClick={()=>setOpen(true)}><Icon name="network"/>{tr('Play along')}</button>
  {open&&<Modal label="Play along" className="rooms-dialog startup-join play-along-dialog" onCancel={()=>{if(!pending)setOpen(false);}}>
   <header><div><span className="rooms-eyebrow">{tr('PLAY ALONG')}</span><h2>{leader?translateFormat('Listen to {room} here too?',{room:leader.name}):tr('Play along')}</h2></div><Icon name="network" size={38}/></header>
   <p className="rooms-dialog-description">{tr('Listen here too? The playing room stays the leader and keeps its queue and volume. Music Assistant may briefly interrupt playback while adding this TuneBox.')}</p>
   {!data&&<p role="status"><span className="rooms-spinner"/> {tr('Checking rooms…')}</p>}
   {choice&&<div className="startup-join-choices"><div><Icon name="speaker" size={30}/><div><strong>{choice.name}</strong><span>{choice.title||tr('Playing')}{choice.artist?' · '+choice.artist:''}</span></div><button disabled={pending||data.stale||data.busy||data.locked||!volumeReady||!controlToken} onClick={join} aria-label={translateFormat('Join {room}',{room:choice.name})}>{pending?<span className="rooms-spinner"/>:<Icon name="network"/>}{tr(pending?'Synchronizing…':'Listen together')}</button></div></div>}
   {afterStop&&<p role="status">{tr('TuneBox stops its own music first, then joins.')}</p>}
   {reason&&<p role="status">{reason}</p>}
   {local&&<p className="startup-join-volume">{tr('TuneBox volume')}: {local.volume??'—'}%{local.muted?' · '+tr('Muted'):''}</p>}
   {choice&&!volumeReady&&<p role="status">{tr('Check or lower TuneBox volume in Rooms before joining.')}</p>}
   {data?.locked&&onUnlock&&<button disabled={pending} onClick={()=>{setOpen(false);onUnlock?.();}}><Icon name="lock"/>{tr('Unlock settings to join')}</button>}
   {data?.stale&&<p role="status">{tr('Waiting for current room status…')}</p>}
   {error&&<p className="rooms-error" role="alert">{tr(error)}</p>}
   <footer>{onRooms&&<button disabled={pending} onClick={()=>{setOpen(false);onRooms();}}>{tr('Open Rooms')}</button>}<button disabled={pending} onClick={()=>setOpen(false)}>{tr('Cancel')}</button></footer>
  </Modal>}
 </>;
}
