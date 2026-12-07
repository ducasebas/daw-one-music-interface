import React,{useEffect,useState} from 'react';
import {tr,translateFormat} from '../shared/i18n.js';
import {Icon} from './Icon.jsx';
import {Modal} from './Modal.jsx';
import {listeningSource} from '../shared/listening-sources.js';
import {sourceQuality} from '../shared/now-playing.js';
import {useTrackRadio} from './SongRadio.jsx';
import {release} from '../shared/release.js';
const sourceNames={'music-assistant':'Music Assistant',spotify:'Spotify Connect',bluetooth:'Bluetooth',simulation:'Simulation',none:'No source'};
const onOff=v=>v===true?tr('On'):v===false?tr('Off'):tr('Not available');
/** 3.28.7 (owner, 7 December 2026): an "i" in the footer with what is playing and how: source, quality, radio mode,
 * keep playing, crossfade, automatic sound (DSP), volume, queue and more. Read-only; it changes nothing. */
export function FooterInfo({snapshot,prefs,offline}){
 const [open,setOpen]=useState(false);
 return <>
  <button className="m2-info" aria-label={tr('Playback information')} title={tr('Playback information')} aria-haspopup="dialog" onClick={()=>setOpen(true)}><Icon name="info" size={28}/></button>
  {open&&<FooterInfoDialog snapshot={snapshot} prefs={prefs} offline={offline} onClose={()=>setOpen(false)}/>}
 </>;
}
function FooterInfoDialog({snapshot,prefs,offline,onClose}){
 const [output,setOutput]=useState(null),[crossfade,setCrossfade]=useState(null);
 useEffect(()=>{if(offline)return;let live=true;
  fetch('/api/playback/diagnostics',{cache:'no-store',signal:AbortSignal.timeout(5000)}).then(r=>r.ok?r.json():null).then(v=>{if(live)setOutput(v?.output||null);}).catch(()=>{});
  fetch('/api/music/crossfade',{cache:'no-store',signal:AbortSignal.timeout(5000)}).then(r=>r.json()).then(v=>{if(live)setCrossfade(v);}).catch(()=>{if(live)setCrossfade({supported:false});});
  return()=>{live=false;};},[offline]);
 const p=snapshot.playback||{},source=listeningSource(snapshot),track=p.queue?.[p.index??0],next=p.queue?.[(p.index??0)+1];
 const radio=useTrackRadio(p);
 const bluetooth=source==='bluetooth'?snapshot.bluetooth:null;
 const quality=bluetooth?[bluetooth.codec,bluetooth.bitrate?`${Math.round(bluetooth.bitrate/1000)} kbit/s`:null].filter(Boolean).join(' · ')||null:sourceQuality(p.sourceFormat);
 const out=output?[output.format,output.rate?`${output.rate/1000} kHz`:null,output.channels?translateFormat('{count} channels',{count:output.channels}):null].filter(Boolean).join(' · '):null;
 const xf=!crossfade?tr('Reading…'):!crossfade.supported?tr('Not available'):!crossfade.enabled?tr('Off'):crossfade.mode==='smart_crossfade'?tr('Smart'):translateFormat('{seconds} s',{seconds:String(crossfade.seconds??'—').replace('.',',')});
 const audio=snapshot.audio||{},limit=prefs?.volumeDragLimit;
 const volume=audio.muted?tr('Muted'):Number.isFinite(audio.volume)?`${audio.volume}%`+(Number.isFinite(limit)?' · '+translateFormat('safe up to {level}%',{level:limit}):''):tr('Not available');
 const genres=Array.isArray(track?.genres)&&track.genres.length?track.genres.slice(0,3).join(', '):null;
 const ma=source==='music-assistant',rows=[
  ['Source',tr(sourceNames[source]||source)],
  ['Source quality',quality||tr('Not reported')],
  ['Output',out||tr(offline?'Offline':'Not reported')],
  ...(ma?[['Track radio',onOff(radio.on)],['Keep playing (∞)',onOff(p.keepPlaying===true||(p.keepPlaying===undefined?prefs?.keepPlaying!==false:false))],['Crossfade',xf]]:[]),
  ['Automatic sound (DSP)',onOff(snapshot.automaticDsp?.settings?.enabled===true)],
  ['Volume',volume],
  ...(genres?[['Genre',genres]]:[]),
  ...(p.queue?.length?[['Queue',translateFormat('{count} songs',{count:p.queue.length})+(next?.title?' · '+translateFormat('next: {title}',{title:next.title}):'')]]:[]),
  ['Audio measurement (PCM)',snapshot.audioSuspended?tr('Suspended'):onOff(!!prefs?.visualizer&&prefs.visualizer!=='off')],
  ['Software',release.label],
 ];
 return <Modal className="footer-info-dialog" label="Playback information" onCancel={onClose}>
  <header className="footer-info-head"><span className="footer-info-icon"><Icon name="info" size={34}/></span><div><h3>{tr('Playback information')}</h3>{track?.title&&<p>{track.title}{track.artist?' · '+track.artist:''}</p>}</div></header>
  <dl className="footer-info-list">{rows.map(([k,v])=><React.Fragment key={k}><dt>{tr(k)}</dt><dd>{v}</dd></React.Fragment>)}</dl>
  <div className="footer-info-actions"><button onClick={onClose}>{tr('Close')}</button></div>
 </Modal>;
}
