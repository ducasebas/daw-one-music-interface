import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useDeviceUpdates} from './DeviceUpdates.jsx';
import {Icon} from './Icon.jsx';
import {tr} from '../shared/i18n.js';

/** A physical hold needs the same visible shutdown feedback as the screen button. */
export function PhysicalPowerFeedback({shutdown}){
  const [dismissed,setDismissed]=useState(null),[dark,setDark]=useState(false),surface=useRef(null);
  const active=!!shutdown?.id&&shutdown.id!==dismissed;
  useEffect(()=>{if(!active)return;setDark(false);const app=document.getElementById('root'),previous=app?.inert;if(app)app.inert=true;surface.current?.focus();const timer=setTimeout(()=>setDark(true),3500);return()=>{clearTimeout(timer);if(app)app.inert=previous;};},[active,shutdown?.id]);
  return active&&createPortal(<div ref={surface} tabIndex={-1} className="power-off-surface" role="status" aria-label={tr('Power off in progress')}>
    {!dark&&<><Icon name="power" size={48}/><p>{tr('Shutting down…')}</p></>}
    {shutdown.simulated&&<button onClick={()=>setDismissed(shutdown.id)}>{tr('Return to simulation')}</button>}
  </div>,document.body);
}

/** 3.19.2: a destructive action needs a 1.5 s hold, so a stray or misplaced tap (30 November 2026) cannot trigger it.
 * 3.22: shared by power off and restart. */
function HoldButton({label,idle,busy,working,disabled,onConfirm,className=''}){
  const hold=useRef(null),[holding,setHolding]=useState(false);
  const start=()=>{if(hold.current||working||disabled)return;setHolding(true);hold.current=setTimeout(()=>{hold.current=null;setHolding(false);onConfirm();},1500);};
  const stop=()=>{if(hold.current){clearTimeout(hold.current);hold.current=null;}setHolding(false);};
  useEffect(()=>()=>{if(hold.current)clearTimeout(hold.current);},[]);
  return <button disabled={disabled} className={'power-hold '+className} aria-label={tr(label)} data-holding={holding||undefined}
    onPointerDown={e=>{e.preventDefault();start();}} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
    onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();start();}}} onKeyUp={e=>{if(e.key==='Enter'||e.key===' ')stop();}}
    onClick={e=>e.preventDefault()}>{tr(working?busy:holding?'Keep holding…':idle)}</button>;
}

export function PowerOffButton({offline=false,label=false,onRest=null}){
  const updates=useDeviceUpdates(),dialog=useRef(null),trigger=useRef(null);
  const [phase,setPhase]=useState('idle'),[error,setError]=useState(''),[simulated,setSimulated]=useState(false),[restarting,setRestarting]=useState(false);
  const offSurface=useRef(null),offActive=['shutting-down','dark'].includes(phase);
  const supported=updates?.info?.manager?.powerOffSupported===true;
  useEffect(()=>{if(!offActive)return;const app=document.getElementById('root'),wasInert=app?.inert;if(app)app.inert=true;offSurface.current?.focus();return()=>{if(app)app.inert=wasInert;trigger.current?.focus();};},[offActive]);
  useEffect(()=>{if(phase!=='shutting-down')return;const timer=setTimeout(()=>setPhase('dark'),3500);return()=>clearTimeout(timer);},[phase]);
  async function powerOff(){
    setError('');setPhase('sending');dialog.current.close();
    try{
      const result=await updates.action('power-off',{confirmed:true});
      setSimulated(result.simulated===true);setRestarting(false);dialog.current.close();setPhase('shutting-down');
    }catch(e){setError(e.message);setPhase('idle');if(!dialog.current.open)dialog.current.showModal();}
  }
  // 3.22: restart instead of powering off. The device manager only restarts while this TuneBox is silent.
  async function restart(){
    setError('');setPhase('restarting');dialog.current.close();
    try{
      const result=await updates.action('reboot',{confirmed:true});
      setSimulated(result?.simulated===true);setRestarting(true);dialog.current.close();setPhase('shutting-down');
    }catch(e){setError(/stop playback/i.test(e.message)?'Pause the music on this TuneBox first, then restart.':e.message);setPhase('idle');if(!dialog.current.open)dialog.current.showModal();}
  }
  // 3.22: screen off (rest) without stopping anything.
  const rest=()=>{dialog.current.close();onRest?.();};
  const working=phase==='sending'||phase==='restarting',blocked=!supported||offline||updates?.info?.offline||updates?.pending||working;
  return <>
    <button ref={trigger} className={label?'system-power-button':undefined} aria-label={tr('Power off TuneBox')} onClick={()=>{setError('');updates?.refresh();dialog.current.showModal();}}><Icon name="power" size={24}/>{label&&tr('Power off TuneBox')}</button>
    <dialog ref={dialog} className="power-dialog" aria-label={tr('Power off TuneBox')} onClose={()=>trigger.current?.focus()} onCancel={event=>{if(working)event.preventDefault();}}>
      <Icon name="power" size={44}/><h2>{tr('Power off TuneBox?')}</h2>
      <p>{tr('Stop audio on this TuneBox, turn off the display and shut down the Raspberry Pi.')}</p>
      <p>{tr('To start again, reconnect power or use a supported hardware power button. Software shutdown does not disconnect the power supply; its LED may stay on.')}</p>
      {updates?.info?.manager?.simulated&&<p>{tr('Simulation — no device will be shut down.')}</p>}
      {!supported&&<p role="status">{tr('Power off requires the updated device manager on the Pi.')}</p>}
      {error&&<p role="alert">{tr(error)}</p>}
      {onRest&&<div className="power-alternatives">
        <button disabled={working} onClick={rest}><Icon name="moon" size={24}/>{tr('Screen off')}<small>{tr('Music keeps playing')}</small></button>
        <HoldButton className="power-restart" label="Restart TuneBox" idle="Hold to restart" busy="Restarting…" working={phase==='restarting'} disabled={blocked} onConfirm={restart}/>
      </div>}
      <div className="power-actions"><button autoFocus disabled={working} onClick={()=>dialog.current.close()}>{tr('Cancel')}</button>
        {!onRest&&<HoldButton className="power-restart" label="Restart TuneBox" idle="Hold to restart" busy="Restarting…" working={phase==='restarting'} disabled={blocked} onConfirm={restart}/>}
        <HoldButton label="Power off" idle="Hold to power off" busy="Shutting down…" working={phase==='sending'} disabled={blocked} onConfirm={powerOff}/></div>
    </dialog>
    {offActive&&createPortal(<div ref={offSurface} tabIndex={-1} className="power-off-surface" role="status" aria-label={tr(restarting?'Restart in progress':'Power off in progress')}>
      {phase==='shutting-down'&&<><Icon name={restarting?'update':'power'} size={48}/><p>{tr(restarting?'Restarting… TuneBox is back in about a minute.':'Shutting down…')}</p></>}
      {simulated&&<button onClick={()=>{setPhase('idle');setRestarting(false);}}>{tr('Return to simulation')}</button>}
    </div>,document.body)}
  </>;
}
