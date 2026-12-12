import {SettingRange} from './SettingRange.jsx';
import {tr,translateFormat} from "../shared/i18n.js";
import {screenOffChoices,screenOffLabel} from '../shared/screen-off.js';
import React,{useEffect,useRef,useState} from 'react';
import {useDeviceUpdates} from './DeviceUpdates.jsx';
import {displayDefaults,timeoutChoices} from '../shared/display-settings.js';
import {ScreenSettings} from './WallExperience.jsx';
import {useTemperatureDisplay} from './useTemperatureDisplay.js';
import {Icon} from './Icon.jsx';

const throttleLabels=[['underVoltage','Under-voltage'],['frequencyCapped','CPU speed capped'],['throttled','Throttled'],['softTemperatureLimit','Temperature limit']];
/** Raspberry Pi firmware flags: problems right now, and what happened since the last start. */
export function ThrottleCard({throttle}){
 const now=throttle?throttleLabels.filter(([k])=>throttle.now[k]).map(([,l])=>l):[],past=throttle?throttleLabels.filter(([k])=>throttle.sinceBoot[k]&&!throttle.now[k]).map(([,l])=>l):[];
 const state=!throttle?'unknown':now.length?'now':past.length?'past':'ok';
 return <article className="throttle-card" data-state={state}><Icon name="hardware" size={34}/><span>{tr('Raspberry Pi power & throttling')}</span>
  <strong>{!throttle?tr('Not reported'):now.length?now.map(tr).join(' · '):tr('OK')}</strong>
  <small>{!throttle?tr('The firmware does not report throttling here.'):past.length?tr('Since start')+': '+past.map(tr).join(' · '):tr('No throttling since start')} · {throttle?.raw||''}</small></article>;
}
/** 3.18: the SD card (make, age, size) and how full the system disk is, with plain warnings. */
export function StorageCard({storage}){
 const card=storage?.card,fs=storage?.filesystem,w=storage?.warnings||[];
 const gb=b=>Number.isFinite(b)?(b/1e9).toFixed(b<1e10?1:0)+' GB':null;
 const state=!storage?'unknown':w.includes('old')||w.includes('full')?'past':'ok';
 const title=[card?.maker,card?.name,gb(card?.capacityBytes)].filter(Boolean).join(' · ');
 const advice=w.includes('old')&&w.includes('full')?'An older, nearly full card. Replace it with a 32 GB+ A1/A2 card.':w.includes('old')?'An older card. Replace it with a 32 GB+ A1/A2 card if updates fail.':w.includes('full')?'The system disk is nearly full.':'Card and disk look fine.';
 return <article className="throttle-card storage-card" data-state={state}><Icon name="storage" size={34}/><span>{tr('SD card & storage')}</span>
  <strong>{storage?(title||tr('Card not identified')):tr('Not reported')}</strong>
  <small>{storage?[card?.made?translateFormat('Made {date}',{date:card.made}):null,fs?translateFormat('{used}% in use · {free} free',{used:fs.usedPercent,free:gb(fs.freeBytes)}):null,tr(advice)].filter(Boolean).join(' · '):tr('Storage details are not available here.')}</small></article>;
}
export function SensorDashboard({snapshot,offline=false}) {
  const telemetry=snapshot.hardwareTelemetry;
  const temperature=useTemperatureDisplay(telemetry?.temperature,offline);
  const reading=(metric,digits,unit,value)=>!offline&&metric?.status==='ok'&&Number.isFinite(value??metric.value)?(value??metric.value).toFixed(digits)+' '+unit:'Unavailable';
  return <section className="sensor-dashboard" aria-label={tr("Sensors")}>
    <article><Icon name="case-temp" size={34}/><span>{tr("Case temperature")}</span><strong>{tr(reading(telemetry?.temperature,1,'°C',temperature))}</strong><small>{tr("PCT2075 · I²C")}</small></article>
    <article><Icon name="sun" size={34}/><span>{tr("Ambient light")}</span><strong>{tr(reading(telemetry?.light,0,'lux'))}</strong><small>{tr("TSL2591 · I²C")}</small></article>
    <ThrottleCard throttle={offline?null:snapshot.hostTelemetry?.throttle}/>
    <StorageCard storage={offline?null:snapshot.hostTelemetry?.storage}/>
    <p role="status">{tr(offline?'Connection lost. Sensor readings are unavailable.':telemetry?.enabled?'Live sensor readings. Temperature changes are gently filtered.':'Sensor service is not connected. Run the sensor installer on the Pi.')}</p>
  </section>;
}

export function DisplaySettings({prefs,update,offline=false,snapshot}) {
  const device=useDeviceUpdates();
  const [data,setData]=useState(null),[draft,setDraft]=useState(null),[notice,setNotice]=useState('');
  const timer=useRef(null),latest=useRef(null);
  useEffect(()=>{let live=true;fetch('/api/display').then(r=>{if(!r.ok)throw Error();return r.json();}).then(v=>{if(live){setData(v);setDraft(v.settings);latest.current=v.settings;}}).catch(()=>{if(live)setNotice('Display settings are unavailable while offline.');});return()=>{live=false;clearTimeout(timer.current);};},[]);
  async function save(value){
    try{
      const r=await fetch('/api/display',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':device?.info?.controlToken||''},body:JSON.stringify(value),signal:AbortSignal.timeout(5000)});
      if(!r.ok)throw Error();setNotice('Saved');
    }catch{setNotice('Could not save display settings. Check the connection.');}
  }
  const change=(key,value)=>{const next={...(latest.current||displayDefaults),[key]:value};latest.current=next;setDraft(next);setNotice('');clearTimeout(timer.current);timer.current=setTimeout(()=>save(next),350);};
  const value=draft||displayDefaults,disabled=offline||!draft||!device?.info?.controlToken;
  return <div className="display-settings">
    <div className="settings-fields">
      <label>{tr("Screen timeout")}<select aria-label={tr("Screen timeout")} disabled={disabled} value={value.timeoutSeconds} onChange={e=>change('timeoutSeconds',Number(e.target.value))}>{timeoutChoices.map(n=><option key={n} value={n}>{n===0?tr('Never'):n<60?n+' '+tr('seconds'):n/60+' '+tr(n===60?'minute':'minutes')}</option>)}</select></label>
      <label>{tr('Turn the screen off')}<select aria-label={tr('Turn the screen off')} disabled={disabled} value={value.offAfterSeconds??3600} onChange={e=>change('offAfterSeconds',Number(e.target.value))}>{screenOffChoices.map(n=><option key={n} value={n}>{n?translateFormat('{time} after screen rest',{time:tr(screenOffLabel(n))}):tr('Never')}</option>)}</select><small>{tr('Screen preservation: a display that stays lit for hours wears faster and can keep a faint image. After this time without a touch the backlight turns off completely. Music keeps playing, and a touch wakes the screen.')}</small></label>
      {(value.offAfterSeconds??3600)>0&&<label className="setting-switch"><span>{tr('Also while music plays')}</span><input aria-label={tr('Also while music plays')} type="checkbox" role="switch" disabled={disabled} checked={value.offWhilePlaying===true} onChange={e=>change('offWhilePlaying',e.target.checked)}/></label>}
      <label className="setting-switch"><span>{tr("Automatic brightness")}<small>{tr("Adjust the DSI backlight using the light sensor.")}</small></span><input aria-label={tr("Automatic brightness")} type="checkbox" role="switch" disabled={disabled||!data?.backlight?.supported} checked={value.brightnessMode==='auto'} onChange={e=>change('brightnessMode',e.target.checked?'auto':'manual')}/></label>
      <label>{tr("Brightness ")}<output>{tr(value.brightness)}%</output><SettingRange aria-label={tr("Manual brightness")} min="5" max="100" disabled={disabled} value={value.brightness} onChange={e=>change('brightness',Number(e.target.value))}/><small>{tr(value.brightnessMode==='auto'?'Used when a light reading is unavailable.':'Manual backlight level.')}</small></label>
      {value.brightnessMode==='auto'&&<><label>{tr("Minimum brightness ")}<output>{tr(value.minimum)}%</output><SettingRange aria-label={tr("Minimum brightness")} min="5" max={value.maximum} value={value.minimum} disabled={disabled} onChange={e=>change('minimum',Number(e.target.value))}/></label><label>{tr("Maximum brightness ")}<output>{tr(value.maximum)}%</output><SettingRange aria-label={tr("Maximum brightness")} min={value.minimum} max="100" value={value.maximum} disabled={disabled} onChange={e=>change('maximum',Number(e.target.value))}/></label></>}
    </div>
    {!data?.backlight?.supported&&<p className="settings-note">{tr("Physical brightness control requires the display service on the Pi.")}</p>}
    <ScreenSettings prefs={prefs} update={update} snapshot={snapshot}/>
    <p role="status" className="settings-note">{tr(notice)}</p>
  </div>;
}
