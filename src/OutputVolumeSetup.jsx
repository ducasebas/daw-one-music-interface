import React,{useState} from 'react';
import {Modal} from './Modal.jsx';
import {tr} from '../shared/i18n.js';

/** A deliberate, quiet handover from a variable network input to local amplifier volume. */
export function OutputVolumeSetup({snapshot,token,onSnapshot}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false);
 if(!snapshot.outputVolume?.supported||!snapshot.outputVolume.setupRequired&&!open)return null;
 async function configure(){
  if(busy)return;setBusy(true);setError('');
  try{
   const r=await fetch('/api/output/setup',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':token||''},body:JSON.stringify({confirmed:true}),signal:AbortSignal.timeout(30000)}),data=await r.json();
   if(data.snapshot)onSnapshot?.(data.snapshot);else if(r.ok)onSnapshot?.(data);
   if(!r.ok)throw Error(data.error||'Local volume setup failed');setDone(true);
  }catch(e){setError(e.message);}finally{setBusy(false);}
 }
 return <><button className="output-volume-setup" onClick={()=>setOpen(true)}>{tr('Finish local volume setup')}</button>{open&&<Modal label="Local amplifier volume" onCancel={()=>{if(!busy)setOpen(false);}}>
  <h2>{tr('Volume stays on this TuneBox')}</h2>
  <p>{tr(done?'Ready. TuneBox starts at volume 0. Raise it to the level you want.':'This sets the Music Assistant input to a fixed level. Volume and mute then work on this TuneBox, even without Music Assistant. Other players keep their settings.')}</p>
  {!done&&<p>{tr('TuneBox first lowers its own amplifier to 0. Music Assistant will still choose and play music; use TuneBox for its volume.')}</p>}
  {error&&<p role="alert">{tr(error)}</p>}
  <div className="settings-actions"><button disabled={busy} onClick={()=>setOpen(false)}>{tr(done?'Close':'Later')}</button>{!done&&<button disabled={busy||!token} aria-busy={busy} onClick={configure}>{busy&&<span className="ui-spinner" aria-hidden="true"/>}{tr(busy?'Configuring local volume…':'Configure local volume')}</button>}</div>
 </Modal>}</>;
}
