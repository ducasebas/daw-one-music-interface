import {SettingRange} from './SettingRange.jsx';
import React,{useEffect,useState} from 'react';
import {tr,translateFormat} from '../shared/i18n.js';
import {useDeviceUpdates} from './DeviceUpdates.jsx';
import {crossfadeDefaultSeconds} from '../shared/crossfade.js';
const modeLabels={standard_crossfade:'Standard',smart_crossfade:'Smart'};
/** Crossfade between songs, stored in Music Assistant: per player (older versions) or globally for all players
 * (current versions). Applies immediately. Without a Music Assistant connection it stays hidden; when Music Assistant
 * is connected but reports no crossfade setting, a short reason is shown instead of hiding it silently (3.28.7). */
export function CrossfadeSetting({offline=false}){
 const device=useDeviceUpdates(),[state,setState]=useState(null),[seconds,setSeconds]=useState(crossfadeDefaultSeconds),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{if(offline)return;let live=true;fetch('/api/music/crossfade',{cache:'no-store'}).then(r=>r.json()).then(v=>{if(!live)return;setState(v);if(v.enabled&&Number.isFinite(v.seconds))setSeconds(v.seconds);}).catch(()=>{if(live)setState({supported:false});});return()=>{live=false;};},[offline]);
 if(!state?.supported){
  const reason=state?.reason==='not-reported'?'Music Assistant reports no crossfade setting for this player.':state?.reason==='unavailable'?'Crossfade could not be read from Music Assistant.':'';
  return reason&&!offline?<div className="crossfade-setting" data-supported="false"><p><strong>{tr('Crossfade between songs')}</strong> · {tr(reason)}</p></div>:null;
 }
 async function save(enabled,value=seconds,mode){setBusy(true);setNotice('');try{const body={enabled,seconds:value,...(mode?{mode}:{})};const r=await fetch('/api/music/crossfade',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':device?.info?.controlToken||''},body:JSON.stringify(body)});const v=await r.json();if(!r.ok)throw Error(v.error||'Crossfade could not be changed');setState(v);if(Number.isFinite(v.seconds))setSeconds(v.seconds);setNotice(!v.enabled?'Crossfade off':v.mode==='smart_crossfade'?'Smart crossfade on':translateFormat('Crossfade {seconds} s',{seconds:String(v.seconds).replace('.',',')}));}catch(e){setNotice(e.message);}finally{setBusy(false);}}
 const step=state.step||1,global=state.kind==='global',modes=global&&Array.isArray(state.modes)?state.modes:[];
 const smart=state.mode==='smart_crossfade';
 return <div className="crossfade-setting" data-scope={global?'all-players':'player'}>
  <label className="hub-check"><input type="checkbox" aria-label={tr('Crossfade between songs')} checked={state.enabled===true} disabled={busy||offline} onChange={e=>save(e.target.checked)}/>{tr('Crossfade between songs')}</label>
  {state.enabled&&modes.length>1&&<label>{tr('Crossfade type')}<select aria-label={tr('Crossfade type')} value={state.mode||''} disabled={busy||offline} onChange={e=>save(true,seconds,e.target.value)}>{modes.map(m=><option key={m} value={m}>{tr(modeLabels[m]||m)}</option>)}</select></label>}
  {state.enabled&&!smart&&<label>{tr('Crossfade length')}<SettingRange aria-label={tr('Crossfade length')} min={state.min} max={state.max} step={step} value={seconds} disabled={busy||offline} onChange={e=>setSeconds(Number(e.target.value))} onCommit={value=>save(true,value)}/><output>{String(seconds).replace('.',',')} s</output></label>}
  {state.enabled&&smart&&<p>{tr('Smart crossfade: Music Assistant chooses the length per transition from the music.')}</p>}
  <p>{tr(global?'Stored in Music Assistant and applies to all its players, also in other rooms. Takes effect from the next song.':step===1?'Stored in Music Assistant for this TuneBox. This Music Assistant version accepts whole seconds.':'Stored in Music Assistant for this TuneBox.')}</p>
  {notice&&<p role="status" className="settings-note">{tr(notice)}</p>}
 </div>;
}
