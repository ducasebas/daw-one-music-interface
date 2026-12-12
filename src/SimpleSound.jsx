import {SettingRange} from './SettingRange.jsx';
import React from 'react';
import {tr} from '../shared/i18n.js';
import {soundCurve,soundSettings,dspSwitchValues} from '../shared/dsp-settings.js';

/** GUI 3.14 SOUND: the everyday layer over the Louder DSP. Every control says what it does;
 * changes apply on Save through the same headroom-protected, verified path as Advanced. */
export function SimpleSound({controls,sound,onChange,automatic,roomProfile,onRoom,custom=false,disabled=false,loading=false,error='',onRetry}){
 const value=soundSettings(sound);
 if(loading)return <section className="simple-sound" aria-label={tr('Sound')} aria-busy="true"><p role="status"><span className="ui-spinner" aria-hidden="true"/>{tr('Reading amplifier controls…')}</p></section>;
 if(error)return <section className="simple-sound" aria-label={tr('Sound')}><p role="alert">{tr(error)}</p><button disabled={disabled} onClick={onRetry}>{tr('Try again')}</button></section>;
 let available=true;try{if(controls?.length)soundCurve(controls,value);else available=false;}catch{available=false;}
 if(!available)return <section className="simple-sound" aria-label={tr('Sound')}><p role="status">{tr('Sound controls need readable amplifier controls. Open Equalizer to check the connection.')}</p></section>;
 const equalizer=controls.find(c=>c.name==='Equalizer'),state=dspSwitchValues(equalizer),eqOn=!!state&&equalizer.value===state.on;
 const set=patch=>{const next=soundSettings({...value,...patch});onChange(next,soundCurve(controls,next));};
 const slider=(key,label,hint)=><label className="simple-sound-slider"><span><strong>{tr(label)}</strong><output>{eqOn?<>{value[key]>0?'+':''}{value[key]} dB</>:'—'}</output></span><SettingRange min={-6} max={6} step={1} value={value[key]} aria-label={tr(label)} disabled={automatic||disabled||!eqOn} onChange={e=>set({[key]:Number(e.target.value)})}/><small>{tr(hint)}</small></label>;
 return <section className="simple-sound" aria-label={tr('Sound')}>
  {automatic&&<p role="status">{tr('Automatic sound is active. Switch it to manual to use these controls.')}</p>}
  {!eqOn&&!automatic&&<p role="status">{tr('Equalizer is off. Choose a sound preset to enable it when you save.')}</p>}
  {/* 3.28.3: the EQ was shaped in the advanced controls; nothing below is applied until a tone is chosen here. */}
  {custom&&!automatic&&<p role="status" className="simple-sound-custom">{tr('The EQ was changed under Advanced. These controls take over only when you change them here.')}</p>}
  <div className="simple-sound-presets" role="radiogroup" aria-label={tr('Sound preset')}>
   {[['flat','Flat','Neutral: the music as recorded.'],['warm','Warm','Slightly softer highs for long listening.'],['soft','Soft','Everything a little quieter and gentler.']].map(([id,name,hint])=><button key={id} role="radio" aria-checked={eqOn&&!custom&&value.preset===id} disabled={automatic||disabled} onClick={()=>set({preset:id})}><strong>{tr(name)}</strong><span>{tr(hint)}</span></button>)}
  </div>
  {slider('bass','Bass','More or less low end (below 250 Hz).')}
  {slider('treble','Treble','More or less sparkle and detail (above 4 kHz).')}
  <label className="hub-check simple-sound-check"><input type="checkbox" checked={value.loudness} disabled={automatic||disabled||!eqOn} onChange={e=>set({loudness:e.target.checked})}/><span><strong>{tr('Loudness')}</strong><small>{tr('Adds a little bass and air so quiet listening still sounds full.')}</small></span></label>
  <div className="simple-sound-room"><span><strong>{tr('Room correction')}</strong><small>{tr(roomProfile?'A room profile exists. Measure again or undo it under Room measurement.':'Off. Measure your room once to correct its strongest resonances.')}</small></span><button onClick={onRoom}>{tr('Room measurement')}</button></div>
  <p className="simple-sound-safety">{tr('Changes apply when you save. Bass, treble and loudness adjust the tone balance without changing your saved amplifier level. Some music may sound a little quieter.')}</p>
 </section>;
}
