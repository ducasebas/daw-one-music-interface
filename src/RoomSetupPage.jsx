import React,{useState} from 'react';
import {tr} from '../shared/i18n.js';
import {RoomMeasurement} from './RoomMeasurement.jsx';

/** The microphone route has one entry point; expert tools remain a separate opt-in. */
export function RoomSetupPage({offline,onStart,onDirty,actionsRef}){
 const [open,setOpen]=useState(false),[visited,setVisited]=useState(false);
 return <div className="room-setup-page">
  <button className="rc-start" onClick={onStart} disabled={offline}><strong>{tr('Start room setup')}</strong><span>{tr('Room, speakers, microphone, calibration and measurement — step by step.')}</span></button>
  {offline&&<p role="status">{tr('Reconnect to start room setup.')}</p>}
  <ol className="room-setup-plan" aria-label={tr('Room measurement plan')}>
   {[
    ['Prepare','Describe your room and speaker positions.'],
    ['Microphone & calibration','Connect the USB microphone and optionally load its calibration file.'],
    ['Measure','Choose a listening target and confirm the audible sweep.'],
    ['Results & correction','Review the measured response, apply your choice and check it with a second sweep.'],
   ].map(([title,hint],i)=><li key={title}><b>{i+1}</b><div><strong>{tr(title)}</strong><p>{tr(hint)}</p></div></li>)}
  </ol>
  <p>{tr('The sweep plays only after your confirmation. You can finish later before starting a measurement.')}</p>
  <details className="rc-advanced" onToggle={event=>{setOpen(event.currentTarget.open);if(event.currentTarget.open)setVisited(true);}}>
   <summary>{tr('Advanced measurement tools')}</summary>
   {visited&&<RoomMeasurement active={open} offline={offline} onDirty={onDirty} actionsRef={actionsRef}/>}
  </details>
 </div>;
}
