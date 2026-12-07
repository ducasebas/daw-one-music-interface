import React,{useEffect,useRef,useState} from 'react';
import {tr,getLanguage} from '../shared/i18n.js';

const types={album:'Album',single:'Single',ep:'EP',compilation:'Compilation',live:'Live album',soundtrack:'Soundtrack'};
const fmt=s=>Number.isFinite(s)&&s>0?`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`:null;

/** 3.20: the back of the cover on Now Playing. Facts come from Music Assistant's metadata (album year, type,
 * label, description; artist biography). It reads them only once the cover is turned over, and shows what the
 * song itself tells when Music Assistant has nothing more. */
/** 3.28.3 (owner, 7 December 2026): the facts are fetched quietly a few seconds after a song starts, so they are
 * there at once when the cover is turned. A small memory keeps the last songs; nothing is fetched while hidden. */
export const albumPreloadMs=6000;
const remembered=new Map();
const aboutKey=key=>key+'|'+(getLanguage()==='nl'?'nl':'en');
function loadAbout(key){
 const id=aboutKey(key);if(remembered.has(id))return remembered.get(id);
 const job=fetch('/api/library/about?key='+encodeURIComponent(key)+'&lang='+(getLanguage()==='nl'?'nl':'en'),{signal:AbortSignal.timeout(12000)}).then(r=>r.json()).then(v=>v?.about||null).catch(()=>{remembered.delete(id);return null;});
 remembered.set(id,job);while(remembered.size>24)remembered.delete(remembered.keys().next().value);
 return job;
}
export function AlbumBack({track,open}){
 const key=track?.mediaKey,[about,setAbout]=useState(null),[state,setState]=useState('idle'),current=useRef(key);current.current=key;
 useEffect(()=>{setAbout(null);setState('idle');},[key]);
 // Preload: a few seconds after the song appears, quietly, while the screen is visible.
 useEffect(()=>{
  if(!key)return;
  const timer=setTimeout(()=>{if(document.hidden)return;loadAbout(key).then(v=>{if(current.current===key){setAbout(v);setState('done');}});},albumPreloadMs);
  return()=>clearTimeout(timer);
 },[key]);
 useEffect(()=>{
  if(!open||!key||state!=='idle')return;setState('loading');
  loadAbout(key).then(v=>{if(current.current===key){setAbout(v);setState('done');}});
 },[open,key,state]);
 const album=about?.album||{},artist=about?.artist||{},genres=about?.genres?.length?about.genres:(track?.genres||[]).slice(0,4);
 const line=[album.year,types[album.type]&&tr(types[album.type]),album.label].filter(Boolean).join(' · ');
 const facts=[fmt(track?.duration)&&[tr('Length'),fmt(track.duration)],about?.popularity!=null&&[tr('Popularity'),about.popularity+'%']].filter(Boolean);
 const empty=state==='done'&&!album.text&&!artist.text;
 const art=typeof track?.artwork==='string'&&/^\/api\/artwork\/[a-f0-9]{64}$/.test(track.artwork)?track.artwork:null;
 return <div className="album-back" style={art?{'--album-art':`url("${art}")`}:undefined} data-art={art?true:undefined}>
  <section>
   <small>{tr('Album')}</small>
   <h3>{album.name||track?.album||track?.title}</h3>
   {line&&<p className="album-back-line">{line}</p>}
   {album.text&&<p className="album-back-text">{album.text}</p>}
   {album.source&&<p className="album-back-source">{tr('Source')}: {album.source}</p>}
  </section>
  {(artist.name||track?.artist)&&<section>
   <small>{tr('Artist')}</small>
   <h4>{artist.name||track?.artist}</h4>
   {artist.text&&<p className="album-back-text">{artist.text}</p>}
   {artist.source&&<p className="album-back-source">{tr('Source')}: {artist.source}</p>}
  </section>}
  {genres.length>0&&<ul className="album-back-chips">{genres.map(g=><li key={g}>{g}</li>)}</ul>}
  {facts.length>0&&<dl className="album-back-facts">{facts.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
  {state==='loading'&&<p className="album-back-note" role="status"><span className="busy-spinner" aria-hidden="true"/>{tr('Looking up album facts…')}</p>}
  {empty&&<p className="album-back-note">{tr('Music Assistant has no story about this album yet.')}</p>}
 </div>;
}
