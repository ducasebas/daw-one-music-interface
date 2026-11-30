import React,{useEffect,useRef,useState} from 'react';
import {clockText} from '../shared/clock-format.js';
import {tr} from '../shared/i18n.js';
import {Icon} from './Icon.jsx';
import {AudioVisualizer} from './AudioVisualizer.jsx';
import {backdropSource,nowPlayingWidgets,widgetSelection,widgetText} from '../shared/now-playing.js';
import {powerIsFresh} from '../shared/power-status.js';

/** Blurred, enlarged, darkened artwork behind Now Playing. The new cover fades in over the
 * old one once it has loaded, so a slow image never leaves a blank or flashing background.
 * Only transform/opacity animate; the blur is computed on a small layer and scaled up. */
export function NowPlayingBackdrop({snapshot,prefs,offline,ready=true}){
 const {mode,src,key}=backdropSource({snapshot,prefs,offline});
 const [layers,setLayers]=useState(()=>ready&&src&&mode==='live'?[{key,src}]:[]);
 const generation=useRef(0);
 useEffect(()=>{
  if(mode!=='live'||!ready)return;
  const own=++generation.current;
  if(!src){setLayers(old=>old.length?[]:old);return;}
  let image,idle,timer;
  const load=()=>{image=new Image();image.onload=()=>{if(own!==generation.current)return;setLayers(old=>old.at(-1)?.src===src?old:[...old.slice(-1),{key,src}]);};image.onerror=()=>{if(own===generation.current)setLayers([]);};image.src=src;};
  // Decode optional decoration after the first usable screen, with a bounded idle wait.
  if(typeof requestIdleCallback==='function')idle=requestIdleCallback(load,{timeout:1500});else timer=setTimeout(load,100);
  return()=>{if(idle!==undefined)cancelIdleCallback(idle);clearTimeout(timer);if(image)image.onload=image.onerror=null;image=null;};
 },[src,mode,ready]);
 if(mode==='off')return null;
 return <div className="np-backdrop" data-mode={mode} data-artwork={layers.length?'true':'false'} aria-hidden="true">
  {mode==='live'&&layers.map((layer,i)=><div key={layer.key} className="np-backdrop-layer" data-current={i===layers.length-1} style={{backgroundImage:`url("${layer.src.replace(/["\\]/g,'')}")`}} onAnimationEnd={()=>{if(i===layers.length-1)setLayers(old=>old.slice(-1));}}/>)}
 </div>;
}

function useNetworkReading(enabled){
 const [value,setValue]=useState(null);
 useEffect(()=>{if(!enabled)return;let live=true;const controller=new AbortController();
  const read=()=>fetch('/api/network',{signal:controller.signal}).then(r=>r.ok?r.json():null).then(v=>{if(live)setValue(v);}).catch(()=>{});
  read();const timer=setInterval(read,30000);return()=>{live=false;clearInterval(timer);controller.abort();};},[enabled]);
 return value;
}
export function useMinuteClock(enabled){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{if(!enabled)return;let timer;const tick=()=>{setNow(Date.now());timer=setTimeout(tick,60000-Date.now()%60000+50);};tick();return()=>clearTimeout(timer);},[enabled]);
 return now;
}
export const HeaderClock=React.memo(function HeaderClock({timeZone,hour12,label=tr('Clock')}){
 const now=useMinuteClock(true),text=clockText(now,{timeZone,hour12}).time;
 return <time className="header-clock" aria-label={label}>{text}</time>;
});
/** Compact tiles chosen in Settings → Display. Tiles with somewhere to go are buttons. */
export function NowPlayingWidgets({snapshot,prefs,offline,onOpen}){
 const ids=widgetSelection(prefs.widgets);
 const network=useNetworkReading(!offline&&ids.includes('wifi'));
 const now=useMinuteClock(ids.includes('clock')||ids.includes('power'));
 // The clock above ticks once a minute; power freshness needs the real time, and the last good reading is kept.
 const lastPower=useRef(null),powerNow=Date.now(),power=snapshot.hostTelemetry?.power;
 if(powerIsFresh(power,powerNow))lastPower.current=power;
 const tiles=nowPlayingWidgets(ids,snapshot,{now,powerNow,lastPower:lastPower.current,offline,network,hour12:snapshot.preferences?.clock?.hour12===true});
 if(!tiles.length)return null;
 return <section className="np-widgets" aria-label={tr('Now Playing widgets')} data-count={tiles.length+(tiles.some(t=>t.wide)?1:0)} data-placement={prefs.widgetPlacement==='top'?'top':'bottom'}>
  {tiles.map(tile=>{if(tile.wide)return <TelemetryTile key={tile.id} tile={tile} prefs={prefs} snapshot={snapshot} offline={offline} onOpen={onOpen}/>;const body=<><Icon name={tile.icon} size={34}/><span className="np-widget-text"><strong>{widgetText(tile.value,tile.params,tr)}</strong>{tile.detail&&<em>{widgetText(tile.detail,tile.params,tr)}</em>}</span></>;
   return tile.action?<button key={tile.id} className="np-widget" aria-label={tr(tile.label)+': '+widgetText(tile.value,tile.params,tr)} data-widget={tile.id} data-available={tile.available} onClick={()=>onOpen?.(tile.action)}>{body}</button>:<article key={tile.id} className="np-widget" aria-label={tr(tile.label)} data-widget={tile.id} data-available={tile.available}>{body}</article>;})}
 </section>;
}
/** 3.18: the wide Telemetry tile: the chosen readings side by side; audio levels are drawn live. */
export function TelemetryTile({tile,prefs,snapshot,offline,onOpen}){
 return <button className="np-widget np-telemetry" data-widget="telemetry" data-wide="true" aria-label={tr('Telemetry')} onClick={()=>onOpen?.(tile.action)}>
  {tile.readings.length?tile.readings.map(r=><span key={r.id} className="np-telemetry-item" data-metric={r.id}><small>{tr(r.label)}</small>{r.live&&snapshot.preferences?.audioEnabled!==true
   ?<strong aria-label={tr('Audio analysis is off')}>{tr('Off')}</strong>:r.live
   ?<span className="np-telemetry-levels"><AudioVisualizer mode="bars" offline={offline} awake paused={!snapshot.playback?.playing} sensitivity={prefs.visualizerSensitivity} response={prefs.visualizerResponse} lowPower={prefs.lowPower} timing={prefs.timing} timeline={snapshot.playback}/></span>
   :<strong aria-label={r.value?undefined:tr('Not available')}>{r.value??'—'}</strong>}</span>):<span className="np-telemetry-item"><strong>{tr('No readings chosen')}</strong></span>}
 </button>;
}
/** Order of the chosen widgets: move a tile left or right; the Now Playing strip follows this order. */
export function WidgetOrder({ids,names,onChange}){
 if(ids.length<2)return null;
 const move=(i,d)=>{const next=[...ids];[next[i],next[i+d]]=[next[i+d],next[i]];onChange(next);};
 return <div className="np-widget-order" role="list" aria-label={tr('Widget order')}>
  <small>{tr('Order')}</small>
  {ids.map((id,i)=><span key={id} role="listitem" className="np-widget-order-item">
   <button type="button" aria-label={tr('Move left')+': '+tr(names[id])} disabled={i===0} onClick={()=>move(i,-1)}><Icon name="back" size={18}/></button>
   <strong>{i+1}. {tr(names[id])}</strong>
   <button type="button" aria-label={tr('Move right')+': '+tr(names[id])} disabled={i===ids.length-1} onClick={()=>move(i,1)}><Icon name="back" size={18} className="np-flip"/></button>
  </span>)}
 </div>;
}
