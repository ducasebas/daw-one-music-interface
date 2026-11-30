import React,{useEffect,useState} from 'react';
import qrcode from 'qrcode-generator';
import {Modal} from './Modal.jsx';
import {Icon} from './Icon.jsx';
import {tr} from '../shared/i18n.js';
import {trackShareLink} from '../shared/share.js';

function Qr({value,label}){const code=qrcode(0,'M');code.addData(value,'Byte');code.make();return <div className="share-qr" role="img" aria-label={tr(label)} dangerouslySetInnerHTML={{__html:code.createSvgTag({scalable:true,margin:2})}}/>;}
const Chips=({items})=>items?.length?<ul className="share-chips">{items.map(g=><li key={g}>{g}</li>)}</ul>:null;

/** 3.19: guests scan the song or the owner's playlist. The music leads; the owner's message follows it. */
export function ShareSong({snapshot,prefs}){
 const [open,setOpen]=useState(false),[target,setTarget]=useState('track'),[preview,setPreview]=useState(null);
 const track=snapshot.playback?.queue?.[snapshot.playback?.index||0],share=prefs?.share||{};
 const song=track&&track.title!=='Unknown title'?trackShareLink(track):null,playlistUrl=share.playlistUrl||'';
 useEffect(()=>{if(!open||!playlistUrl)return;let live=true;fetch('/api/share/playlist',{signal:AbortSignal.timeout(15000)}).then(r=>r.json()).then(v=>{if(live)setPreview(v.playlist||null);}).catch(()=>{});return()=>{live=false;};},[open,playlistUrl]);
 if(!song&&!playlistUrl)return null;
 const choice=target==='playlist'&&playlistUrl||!song?'playlist':'track',url=choice==='playlist'?playlistUrl:song.url;
 return <>
  <button className="m2-share" aria-label={tr('Share')} title={tr('Share')} onClick={()=>{setTarget(song?'track':'playlist');setOpen(true);}}><Icon name="share" size={34}/></button>
  {open&&<Modal className="share-dialog" label="Share" onCancel={()=>setOpen(false)}>
   <button className="share-close" aria-label={tr('Close')} onClick={()=>setOpen(false)}><Icon name="close" size={28}/></button>
   {song&&playlistUrl&&<div className="share-tabs" role="group" aria-label={tr('What to share')}>
    <button aria-pressed={choice==='track'} onClick={()=>setTarget('track')}>{tr('This song')}</button>
    <button aria-pressed={choice==='playlist'} onClick={()=>setTarget('playlist')}>{tr('Playlist')}</button>
   </div>}
   <div className="share-body">
    <Qr value={url} label={choice==='playlist'?'Playlist in Spotify':'This song in Spotify'}/>
    {choice==='track'?<div className="share-preview">
     <div className="share-head">{track.artwork?<img src={track.artwork} alt=""/>:<span className="share-art"><Icon name="playing" size={40}/></span>}
      <div><h3>{track.title}</h3>{track.artist&&<p>{track.artist}</p>}{track.album&&<small>{track.album}</small>}</div></div>
     <Chips items={(track.genres||[]).slice(0,3)}/>
    </div>:<div className="share-preview">
     <div className="share-head">{preview?.artwork?<img src={preview.artwork} alt=""/>:<span className="share-art"><Icon name="library" size={40}/></span>}
      <div><h3>{preview?.name||tr('Playlist')}</h3>{preview?.tracks&&<p>{tr('{count} songs').replace('{count}',preview.tracks)}</p>}</div></div>
     {preview?.artists?.length>0&&<p className="share-artists">{preview.artists.join(' · ')}</p>}
     {preview?.songs?.length>0&&<ol className="share-songs">{preview.songs.map((s,i)=><li key={i}><strong>{s.title}</strong>{s.artist&&<span>{s.artist}</span>}</li>)}</ol>}
     <Chips items={preview?.genres}/>
    </div>}
   </div>
   {share.message&&<p className="share-message">{share.message}</p>}
  </Modal>}
 </>;
}
