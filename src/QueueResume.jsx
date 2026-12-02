import React,{useState,useRef} from 'react';
import {useDeviceUpdates} from './DeviceUpdates.jsx';
import {tr} from '../shared/i18n.js';
export function QueueResume({snapshot,offline,onSnapshot}){
  const saved=snapshot.queueResume,updates=useDeviceUpdates(),[pending,setPending]=useState(false),[error,setError]=useState(''),[dismissed,setDismissed]=useState(null),working=useRef(false);
  if(!saved?.available||dismissed===saved.mediaKey)return null;
  async function resume(){
    if(working.current)return;working.current=true;setPending(true);setError('');
    try{const response=await fetch('/api/queue/resume',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':updates?.info?.controlToken||''},body:JSON.stringify({mediaKey:saved.mediaKey}),signal:AbortSignal.timeout(15000)});const result=await response.json();if(!response.ok)throw Error(result.error||'The saved queue could not be resumed.');onSnapshot?.(result.snapshot);}
    catch(e){setError(e.message);}finally{working.current=false;setPending(false);}
  }
  return <section className="queue-resume" aria-label={tr('Continue listening')}><div><strong>{tr('Your queue is ready')}</strong><span>{saved.title} · {Math.floor(saved.position/60)}:{String(saved.position%60).padStart(2,'0')}</span></div><button disabled={offline||pending} aria-busy={pending} onClick={resume}>{pending&&<span className="ui-spinner"/>}{tr(pending?'Continuing…':'Continue listening')}</button><button disabled={pending} onClick={()=>setDismissed(saved.mediaKey)}>{tr('Not now')}</button>{error&&<p role="alert">{tr(error)}</p>}</section>;
}
