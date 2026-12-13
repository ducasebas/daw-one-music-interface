import React,{useState} from 'react';
import {tr} from '../shared/i18n.js';
import {parseMicrophoneCalibration} from '../shared/microphone-calibration.js';

/** Shared by the guided and advanced microphone pages. Files stay local to TuneBox. */
export function MicrophoneCalibration({value=[],onChange,onReload,disabled=false}){
 const onDevice=new URLSearchParams(location.search).get('screen')==='1';
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState(false);
 async function run(task){if(busy)return;setBusy(true);setError(false);setNotice('Reading calibration…');try{await task();}catch(e){setError(true);setNotice(e.message);}finally{setBusy(false);}}
 return <section className="microphone-calibration" aria-label={tr('Microphone calibration')} aria-busy={busy}>
  <h4>{tr('Microphone calibration')} <small>{tr('Optional')}</small></h4>
  <p className="calibration-state">{tr(value.length?'Calibration curve loaded. Use the file for this microphone serial number and orientation.':'No calibration file loaded. You can continue without one.')}</p>
  <p>{tr('A calibration file corrects the microphone’s response. It is different from the room correction you will measure next.')}</p>
  {onDevice?<><p>{tr('Open the TuneBox web interface on a computer to upload the file, then reload it here.')}</p>{onReload&&<button type="button" disabled={disabled||busy} onClick={()=>run(async()=>{const points=await onReload();onChange(points);setNotice(points.length?'Calibration curve loaded. Use the file for this microphone serial number and orientation.':'No calibration file loaded. You can continue without one.');})}>{busy&&<span className="ui-spinner" aria-hidden="true"/>}{tr('Reload calibration file')}</button>}</>:<label>{tr('Microphone calibration file')}<input aria-label={tr('Microphone calibration file')} type="file" accept=".json,.txt,.cal,.csv,text/plain,application/json" disabled={disabled||busy} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;run(async()=>{if(file.size>262144)throw Error('Calibration file must be smaller than 256 kB');onChange(parseMicrophoneCalibration(await file.text()));setNotice('Calibration file loaded. Continue or save to keep it.');});}}/></label>}
  {value.length>0&&<button type="button" disabled={disabled||busy} onClick={()=>{onChange([]);setError(false);setNotice('Calibration file removed. Continue or save to keep this choice.');}}>{tr('Remove calibration curve')}</button>}
  <p>{tr('UMIK-1: point the microphone upwards and use its 90° calibration file for room measurements. A different microphone needs its own calibration file.')}</p>
  <p className="calibration-note">{tr('Without a microphone calibration file the result includes microphone coloration. Absolute sound pressure is not measured.')}</p>
  {notice&&<p role={error?'alert':'status'}>{busy&&<span className="ui-spinner" aria-hidden="true"/>}{tr(notice)}</p>}
 </section>;
}
