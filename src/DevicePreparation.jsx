import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {tr} from '../shared/i18n.js';
import {preparationSteps,preparationTiming} from '../shared/device-preparation.js';
import {useDeviceUpdates} from './DeviceUpdates.jsx';
import {holdAppInput} from './app-inert.js';
export function DevicePreparation({state}){
  const updates=useDeviceUpdates(),[dismissed,setDismissed]=useState(null),root=useRef(null);
  const active=state?.phase==='working'||state?.phase==='queued'&&state.action==='reboot'&&dismissed!==state.id;
  useEffect(()=>{if(!active)return;const release=holdAppInput(document.getElementById('root'));root.current?.focus();return release;},[active,state?.id]);
  useEffect(()=>{
    if(!active||state.step!=='dimming'||!updates?.info?.controlToken||document.hidden)return;
    let cancelled=false;const timer=setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(cancelled||document.hidden)return;
      fetch('/api/device/ready',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':updates.info.controlToken},body:JSON.stringify({id:state.id}),signal:AbortSignal.timeout(3000)}).catch(()=>{});
    })),preparationTiming.dimMs);
    return()=>{cancelled=true;clearTimeout(timer);};
  },[active,state?.id,state?.step,updates?.info?.controlToken]);
  if(!active)return null;
  const title={install:'Preparing update…',reboot:'Preparing restart…','power-off':'Preparing shutdown…'}[state.action];
  return createPortal(<div className="device-preparation-surface" data-step={state.step} ref={root} tabIndex={-1} role="status" aria-label={tr('Preparing TuneBox')}>
    <div><span className="ui-spinner" aria-hidden="true"/><h2>{tr(state.phase==='queued'?'TuneBox is restarting…':title)}</h2><p>{tr(state.label)}</p>
      <ol>{preparationSteps.map(([step,label])=><li key={step} data-current={step===state.step}>{tr(label)}</li>)}</ol>
      <p>{tr('Your settings are kept. Other rooms keep playing.')}</p>
      {state.action==='install'&&<p>{tr('The screen stays dim during installation. It may briefly flicker, dim further or go dark while display services restart. Keep the power connected.')}</p>}
      {state.simulated&&state.phase==='queued'&&<button onClick={()=>setDismissed(state.id)}>{tr('Return to simulation')}</button>}
    </div>
  </div>,document.body);
}
