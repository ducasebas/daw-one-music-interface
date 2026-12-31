import React,{useCallback,useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Icon} from './Icon.jsx';
import {useQueueDrag} from './queue-drag.js';
import qrcode from 'qrcode-generator';
import './remote.css';
import {release} from '../shared/release.js';
import './press-feedback.css';
import {installPressFeedback} from './press-feedback.js';

/*
 * Phone remote for one TuneBox. Deliberately small and separate from the wall app:
 * it only plays, pauses, skips, searches and changes volume through /api/remote/*.
 */
const words={
 nl:{'Find ticks':'Tikjes zoeken','I hear a tick':'Ik hoor een tik','{n} ticks marked · {s} s left':'{n} tikjes gemarkeerd · nog {s} s','Stop and show the result':'Stop en toon de uitslag','Start the tick check':'Start de tikjescheck','Measure again':'Opnieuw meten','Play music softly. TuneBox measures for 3 minutes; tap the button every time you hear a tick. Nothing about the sound changes.':'Laat zachtjes muziek spelen. TuneBox meet 3 minuten; tik op de knop elke keer dat je een tik hoort. Aan het geluid verandert niets.','Found a cause. See the details on TuneBox: Settings → Sound.':'Oorzaak gevonden. De details staan op TuneBox: Instellingen → Geluid.','A possible cause was found. See TuneBox: Settings → Sound.':'Mogelijke oorzaak gevonden. Zie TuneBox: Instellingen → Geluid.','No tick coincided with anything TuneBox measures: most likely electrical, not the software.':'Geen tik viel samen met iets wat TuneBox meet: waarschijnlijk elektrisch, niet de software.','No ticks were marked.':'Er zijn geen tikjes gemarkeerd.',"Phone name":"Telefoonnaam","Name this phone":"Geef deze telefoon een naam","Use a name you recognize in Party mode.":"Kies een naam die je herkent in Party mode.","Saving…":"Opslaan…","Save":"Opslaan","Later":"Later",'Screen rest photo':'Schermrustfoto','Sending photo…':'Foto versturen…','Photo sent. Accept it on TuneBox: Settings → Display → Background → Your own photo.':'Foto verstuurd. Accepteer hem op TuneBox: Instellingen → Scherm → Achtergrond → Je eigen foto.','Could not send the photo':'De foto kon niet worden verstuurd','This photo is too large':'Deze foto is te groot','Send a JPEG photo':'Stuur een JPEG-foto','This photo could not be read':'Deze foto kon niet worden gelezen','TuneBox notifications':'TuneBox-meldingen','Dismiss':'Verbergen','Update available':'Update beschikbaar','Check Music Assistant':'Controleer Music Assistant','Hardware alert':'Hardwaremelding','Update needs attention':'Update vraagt aandacht','Invite a phone':'Telefoon uitnodigen','Let the other phone scan this code. It works once and expires in 10 minutes.':'Laat de andere telefoon deze code scannen. Hij werkt één keer en verloopt na 10 minuten.','Invitation QR code':'QR-code voor de uitnodiging','The other phone also needs the TuneBox settings PIN.':'De andere telefoon heeft ook de pincode van TuneBox nodig.','Share link':'Link delen','Copy link':'Link kopiëren','Link copied':'Link gekopieerd','Copy the link by hand.':'Kopieer de link met de hand.','Control the music on TuneBox':'Bedien de muziek op TuneBox','Close':'Sluiten','Enter the TuneBox PIN':'Voer de TuneBox-pincode in','This TuneBox uses a settings PIN. Ask the owner for it to control the music.':'Deze TuneBox gebruikt een pincode voor instellingen. Vraag die aan de eigenaar om de muziek te bedienen.','PIN':'Pincode','Pair':'Koppelen','Checking…':'Controleren…','That PIN is not correct.':'Die pincode klopt niet.','Enter the TuneBox settings PIN to pair this phone.':'Voer de pincode van TuneBox in om deze telefoon te koppelen.','Music is waiting in the queue':'Er staat muziek in de wachtrij','1 track is queued after the current one.':'Er staat 1 nummer na het huidige.','{count} tracks are queued after the current one.':'Er staan {count} nummers na het huidige.','Play next':'Als volgende','Add to the end':'Achteraan toevoegen','Replace the queue':'Wachtrij vervangen','Plays after the current track':'Speelt na het huidige nummer','Added to the queue':'Toegevoegd aan de wachtrij','Up next':'Hierna','Track position':'Positie in het nummer','Opening TuneBox remote…':'Afstandsbediening openen…','Pairing with TuneBox…':'Koppelen met TuneBox…','Scan the QR code on TuneBox':'Scan de QR-code op TuneBox','On TuneBox, open Settings → Connections → Phone remote and choose Pair a phone.':'Open op TuneBox Instellingen → Verbindingen → Telefoon-afstandsbediening en kies Telefoon koppelen.','Your phone must be on the same Wi-Fi network as TuneBox.':'Je telefoon moet op hetzelfde wifi-netwerk zitten als TuneBox.','Paired with TuneBox':'Gekoppeld met TuneBox','Reconnecting to TuneBox…':'Opnieuw verbinden met TuneBox…','Nothing is playing':'Er speelt niets','Play':'Afspelen','Pause':'Pauzeren','Previous':'Vorige','Next':'Volgende','Volume down':'Zachter','Volume up':'Harder','Mute':'Dempen','Unmute':'Dempen opheffen','Volume':'Volume','limit':'limiet','Search music':'Muziek zoeken','Song, artist, album or playlist':'Nummer, artiest, album of playlist','Search':'Zoeken','Searching…':'Zoeken…','No results':'Geen resultaten','More results':'Meer resultaten','Play now':'Nu afspelen','Add to queue':'Aan wachtrij','Playing now':'Speelt nu','Search needs a connected Music Assistant.':'Zoeken werkt met een verbonden Music Assistant.','Bluetooth is playing. Choose and skip music on the connected phone; volume works here.':'Bluetooth speelt af. Kies en sla muziek over op de verbonden telefoon; volume werkt hier.','Unpair this phone':'Deze telefoon ontkoppelen','Unpair this phone? You need a new QR code to pair again.':'Deze telefoon ontkoppelen? Je hebt een nieuwe QR-code nodig om opnieuw te koppelen.','Cancel':'Annuleren','Unpair':'Ontkoppelen','Working…':'Bezig…','TuneBox could not be reached. Check the Wi-Fi connection.':'TuneBox is niet bereikbaar. Controleer de wifi-verbinding.','track':'nummer','album':'album','playlist':'playlist','radio':'radio','artist':'artiest','Now Playing':'Speelt nu','Queue':'Wachtrij','More':'Meer','Remote sections':'Onderdelen van de afstandsbediening','Playback information':'Afspeelinformatie','Source':'Bron','Source quality':'Bronkwaliteit','Player':'Speler','Track radio':'Nummerradio','On':'Aan','Off':'Uit','Keep playing':'Blijf spelen','Genre':'Genre','Software':'Software','Start track radio':'Nummerradio starten','Track radio started':'Nummerradio gestart','Radio':'Radio','Replace and start track radio':'Vervangen en nummerradio starten','Nothing is waiting in the queue':'Er wacht niets in de wachtrij','1 song waiting':'1 nummer wacht','{count} songs waiting':'{count} nummers wachten','Show queue':'Wachtrij tonen','Seek':'Spoelen','Music Assistant':'Music Assistant','Spotify Connect':'Spotify Connect','Bluetooth':'Bluetooth','Simulation':'Simulatie','No source':'Geen bron','Like':'Liken','Liked':'Geliket','Like this song':'Dit nummer liken','Song liked in linked accounts':'Nummer geliket in gekoppelde accounts','Saving…':'Opslaan…','Only the owner\'s phone can do this.':'Alleen de telefoon van de eigenaar kan dit.','Rest screen':'Scherm in rust','Wake screen':'Scherm wekken','Hold and drag to move':'Vasthouden en slepen om te verplaatsen','{time} left':'nog {time}','Shuffle the queue':'Wachtrij shuffelen','Shuffled: artists and albums are spread out, songs you just heard come last.':'Geshuffeld: artiesten en albums zijn verspreid, net gehoorde nummers komen achteraan.','Screen off':'Scherm uit','The screen is off. Music keeps playing.':'Het scherm is uit. De muziek speelt door.','The screen is resting':'Het scherm rust','Guest phone':'Gasttelefoon','Owner phone':'Telefoon van de eigenaar','Guests control the music. The owner can like songs, rest the screen and change settings.':'Gasten bedienen de muziek. De eigenaar kan nummers liken, het scherm laten rusten en instellingen wijzigen.','TuneBox settings':'TuneBox-instellingen','On TuneBox, the owner can make this phone an owner phone: Settings → Connections → Phone remote.':'Op TuneBox kan de eigenaar deze telefoon eigenaar maken: Instellingen → Verbindingen → Telefoon-afstandsbediening.','Save failed':'Opslaan mislukt','Save not confirmed':'Opslaan niet bevestigd',
 'Play this song':'Dit nummer afspelen','This song is already on its way. It keeps its place.':'Dit nummer wordt al klaargezet. Het blijft op zijn plek.','Remove from queue':'Uit de wachtrij halen','Removed from the queue':'Uit de wachtrij gehaald','Rooms':'Kamers','Play along':'Meespelen','Play along with {room}':'Meespelen met {room}','Leave group':'Groep verlaten','TuneBox plays along with {room}.':'TuneBox speelt mee met {room}.','TuneBox leads a group.':'TuneBox leidt een groep.','TuneBox stops its own music first.':'TuneBox stopt eerst zijn eigen muziek.','Nothing else is playing that TuneBox can join.':'Er speelt niets anders waar TuneBox bij kan aansluiten.','Lower the TuneBox volume before playing along.':'Zet het TuneBox-volume lager voordat je meespeelt.','Playing along':'Speelt mee','Left the group':'Groep verlaten',
 'Browse':'Bladeren','Playlists':'Playlists','Albums':'Albums','Artists':'Artiesten','Favourites':'Favorieten','Back':'Terug','Open':'Openen','Loading…':'Laden…','Nothing here yet':'Hier staat nog niets','Load more':'Meer laden',
 'TuneBox look':'Uiterlijk van TuneBox','Sound visualizer':'Geluidsvisualisatie','Lights':'Lichtjes','Meters':'Meters','Spectrum':'Spectrum','Retro ride':'Retro ride','Crossfade':'Crossfade','Shorter crossfade':'Kortere crossfade','Longer crossfade':'Langere crossfade','Applies to all Music Assistant players.':'Geldt voor alle Music Assistant-spelers.','Crossfade is not available on this Music Assistant.':'Crossfade is niet beschikbaar in deze Music Assistant.','Sound and equalizer stay on TuneBox itself, so the amplifier is only changed there.':'Klank en equalizer blijven op de TuneBox zelf, zodat de versterker alleen daar wordt aangepast.'},
};
let lang='en';
const t=key=>words[lang]?.[key]??key;
const phoneName=()=>{const ua=navigator.userAgent||'';return /iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android phone':'Phone';};
async function api(path,body){
 const response=await fetch(path,{cache:'no-store',credentials:'same-origin',method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(20000)});
 let value={};try{value=await response.json();}catch{}
 if(!response.ok)throw Object.assign(Error(value.error||t('TuneBox could not be reached. Check the Wi-Fi connection.')),{status:response.status,state:value.state,code:value.code,upcoming:value.upcoming});
 return value;
}

function Remote(){
 const [phase,setPhase]=useState('opening'),[role,setRole]=useState(null),[view,setView]=useState(null),[pending,setPending]=useState(''),[volumePending,setVolumePending]=useState(0),[error,setError]=useState(''),[online,setOnline]=useState(true),[,setLang]=useState(lang);
 const latest=useRef(null);latest.current=view;
 const busy=useRef(false),pendingToken=useRef(null);
 // The TuneBox settings PIN is asked once, after scanning; the code stays valid on a typo.
 async function submitPin(pin){
  setError('');try{await api('/api/remote/pair',{token:pendingToken.current,name:phoneName(),pin});pendingToken.current=null;api('/api/remote/session').then(s=>setRole(s.role||null)).catch(()=>{});setPhase('paired');}
  catch(e){setError(e.message);if(!['pin-wrong','pin-required'].includes(e.code)){pendingToken.current=null;setPhase('unpaired');}}
 }
 const apply=useCallback(value=>{if(!value?.playback)return;setView(value);if(value.language!==lang){lang=value.language;document.documentElement.lang=lang;setLang(lang);}},[]);
 // Pair from the QR fragment once, then forget the code from the address bar.
 useEffect(()=>{let live=true;(async()=>{
  const token=new URLSearchParams(location.hash.slice(1)).get('pair');
  if(token){history.replaceState(null,'',location.pathname);setPhase('pairing');try{await api('/api/remote/pair',{token,name:phoneName()});}catch(e){if(live){if(e.code==='pin-required'){pendingToken.current=token;setPhase('pin');return;}setError(e.message);}}}
  try{const s=await api('/api/remote/session');if(!live)return;setRole(s.role||null);setPhase(s.paired?'paired':'unpaired');}catch(e){if(live){setPhase('unpaired');setError(e.message);}}
 })();return()=>{live=false;};},[]);
 useEffect(()=>{
  if(phase!=='paired')return;let source,retry,closed=false;
  const connect=()=>{source=new EventSource('/api/remote/events');source.onmessage=e=>{try{apply(JSON.parse(e.data));setOnline(true);}catch{}};source.onerror=()=>{source.close();if(closed)return;
   // A short stream interruption is not an outage: only an unreachable TuneBox shows Reconnecting.
   retry=setTimeout(async()=>{try{const s=await api('/api/remote/session');if(!s.paired){setPhase('unpaired');return;}}catch{setOnline(false);}if(!closed)connect();},1500);};};
  connect();return()=>{closed=true;clearTimeout(retry);source?.close();};
 },[phase,apply]);
 // 3.30.1: TuneBox may change this phone's role (owner or guest); the shared view says when phones changed.
 const phones=view?.phones;
 useEffect(()=>{if(phase!=='paired'||phones===undefined)return;api('/api/remote/session').then(s=>{if(s.paired)setRole(s.role||null);}).catch(()=>{});},[phase,phones]);
 async function act(label,path,body){
  if(path==='/api/remote/event'&&view?.outputId&&['volume','mute'].includes(body.type)){
   // A slow skip/search request cannot take away the local amplifier controls.
   setVolumePending(n=>n+1);
   try{const value=await api(path,{...body,outputId:view.outputId,sourceId:view.sourceId});if(latest.current?.outputId===view.outputId&&latest.current?.sourceId===view.sourceId)apply(value);return value;}
   catch(e){if(e.state)apply(e.state);setError(e.message);return null;}
   finally{setVolumePending(n=>Math.max(0,n-1));}
  }
  if(busy.current)return null;busy.current=true;setPending(label);setError('');
  try{const event=path==='/api/remote/event'&&view?.source==='spotify'?{...body,sourceId:view.sourceId}:path==='/api/remote/event'&&view?.controlTarget&&!view.bluetooth?{...body,target:view.controlTarget}:body;const value=await api(path,event);apply(value);return value;}
  catch(e){if(e.code==='queue-not-empty')return {queueChoice:true,upcoming:e.upcoming||0};if(e.status===401)setPhase('unpaired');if(e.state)apply(e.state);setError(e.message);return null;}
  finally{busy.current=false;setPending('');}
 }
 if(phase==='opening'||phase==='pairing')return <main className="remote"><p className="remote-wait" role="status"><span className="remote-spinner" aria-hidden="true"/>{t(phase==='pairing'?'Pairing with TuneBox…':'Opening TuneBox remote…')}</p></main>;
 if(phase==='pin')return <PinEntry error={error} onSubmit={submitPin}/>;
 if(phase==='unpaired')return <main className="remote remote-unpaired"><h1>TuneBox</h1><h2>{t('Scan the QR code on TuneBox')}</h2><p>{t('On TuneBox, open Settings → Connections → Phone remote and choose Pair a phone.')}</p><p>{t('Your phone must be on the same Wi-Fi network as TuneBox.')}</p>{error&&<p role="alert" className="remote-error">{error}</p>}</main>;
 if(!view)return <main className="remote"><p className="remote-wait" role="status"><span className="remote-spinner" aria-hidden="true"/>{t('Opening TuneBox remote…')}</p></main>;
 return <Player view={view} owner={role!=='guest'} pending={pending} volumePending={volumePending>0} error={error} online={online} act={act} onUnpaired={()=>setPhase('unpaired')}/>;
}

const styleKeys={background:'--remote-bg',surface:'--remote-panel',text:'--remote-text',muted:'--remote-muted',accent:'--remote-accent',font:'--remote-font',radius:'--remote-radius'};
/** The phone follows the TuneBox skin: same colours and font, applied as CSS variables. */
function useTuneBoxStyle(style){
 useEffect(()=>{const root=document.documentElement;
  for(const [key,name] of Object.entries(styleKeys)){const v=style?.[key];if(typeof v==='string'&&v.length<120&&!/[;{}<>]/.test(v))root.style.setProperty(name,v);else root.style.removeProperty(name);}
  root.dataset.skin=style?.skin||'';
  root.dataset.weight=style?.weight==='heavy'?'heavy':'normal';
  const meta=document.querySelector('meta[name=theme-color]');if(meta&&style?.background)meta.setAttribute('content',style.background);
 },[style?.skin,style?.background,style?.accent,style?.text,style?.surface,style?.muted,style?.font,style?.radius,style?.weight]);
}
const clock=n=>`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`;
/** Read-only progress: the phone shows where the track is, it does not seek. */
function Progress({p}){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{if(!p.playing||!p.duration)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[p.playing,p.duration]);
 if(!p.duration)return null;
 const at=Math.max(0,Math.min(p.duration,p.position+(p.playing&&p.observedAt?Math.max(0,now-p.observedAt)/1000:0)));
 return <div className="remote-progress" aria-label={t('Track position')}><div><span style={{width:`${at/p.duration*100}%`}}/></div><small><span>{clock(at)}</span><span>{clock(p.duration)}</span></small></div>;
}
function PinEntry({error,onSubmit}){
 const [pin,setPin]=useState(''),[sending,setSending]=useState(false);
 return <main className="remote remote-unpaired"><h1>TuneBox</h1><h2>{t('Enter the TuneBox PIN')}</h2><p>{t('This TuneBox uses a settings PIN. Ask the owner for it to control the music.')}</p>
  <form className="remote-pin" onSubmit={async e=>{e.preventDefault();if(pin.length<4||sending)return;setSending(true);await onSubmit(pin);setSending(false);setPin('');}}>
   <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} aria-label={t('PIN')} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,6))}/>
   <button disabled={pin.length<4||sending}>{t(sending?'Checking…':'Pair')}</button>
  </form>{error&&<p role="alert" className="remote-error">{t(error)}</p>}</main>;
}
/** TuneBox notifications on the phone; dismissed ones stay hidden on this phone until they change. */
function Notifications({items=[]}){
 const read=()=>{try{return JSON.parse(localStorage.getItem('tunebox-remote-dismissed')||'[]');}catch{return [];}};
 const [dismissed,setDismissed]=useState(read),seen=useRef(new Set());
 const key=n=>n.id+'|'+n.title+'|'+n.detail,visible=items.filter(n=>!dismissed.includes(key(n)));
 useEffect(()=>{const fresh=visible.filter(n=>!seen.current.has(key(n)));if(fresh.length&&seen.current.size&&navigator.vibrate)navigator.vibrate(120);for(const n of items)seen.current.add(key(n));},[items]);
 if(!visible.length)return null;
 const dismiss=n=>{const next=[...dismissed,key(n)].slice(-30);setDismissed(next);try{localStorage.setItem('tunebox-remote-dismissed',JSON.stringify(next));}catch{}};
 return <section className="remote-notifications" aria-label={t('TuneBox notifications')}>{visible.map(n=><article key={key(n)} role="status"><div><strong>{t(n.title)}</strong>{n.detail&&<span>{t(n.detail)}</span>}</div><button aria-label={t('Dismiss')} onClick={()=>dismiss(n)}>×</button></article>)}</section>;
}
/** Invite another phone: a single-use code with a QR to scan from this screen, or a link to send. */
function Invite({disabled=false}){
 const [invite,setInvite]=useState(null),[error,setError]=useState(''),[copied,setCopied]=useState(false);
 async function open(){setError('');setCopied(false);try{setInvite(await api('/api/remote/invite',{}));}catch(e){setError(e.message);}}
 const svg=invite?(()=>{const q=qrcode(0,'M');q.addData(invite.url);q.make();return q.createSvgTag({cellSize:6,margin:2,scalable:true});})():'';
 // The clipboard API can be refused (permissions, http on the LAN): fall back to the classic copy before giving up.
 async function copy(){
  setError('');
  try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(invite.url);setCopied(true);return;}}catch{}
  try{const area=document.createElement('textarea');area.value=invite.url;area.setAttribute('readonly','');area.style.position='fixed';area.style.opacity='0';document.body.append(area);area.select();const ok=document.execCommand('copy');area.remove();if(ok){setCopied(true);return;}}catch{}
  setError(t('Copy the link by hand.'));
 }
 return <>
  <button disabled={disabled} onClick={open}>{t('Invite a phone')}</button>
  {error&&!invite&&<p role="alert" className="remote-error">{t(error)}</p>}
  {invite&&<div className="remote-sheet remote-invite" role="dialog" aria-modal="true" aria-label={t('Invite a phone')}>
   <h2>{t('Invite a phone')}</h2><p>{t('Let the other phone scan this code. It works once and expires in 10 minutes.')}</p>
   <div className="remote-qr" aria-label={t('Invitation QR code')} role="img" dangerouslySetInnerHTML={{__html:svg}}/>
   {invite.pinRequired&&<p>{t('The other phone also needs the TuneBox settings PIN.')}</p>}
   <code>{invite.url}</code>
   <div className="remote-invite-actions">{navigator.share&&<button onClick={()=>navigator.share({title:'TuneBox',text:t('Control the music on TuneBox'),url:invite.url}).catch(()=>{})}>{t('Share link')}</button>}<button onClick={copy}>{t(copied?'Link copied':'Copy link')}</button><button onClick={()=>setInvite(null)}>{t('Close')}</button></div>
   {error&&<p role="alert" className="remote-error">{t(error)}</p>}
  </div>}
 </>;
}
// Screen rest photo: shrunk and re-encoded here (the canvas drops EXIF and location data), then accepted on TuneBox itself.
async function shrinkPhoto(file){
 const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
 const scale=Math.min(1,1600/bitmap.width,1000/bitmap.height),canvas=document.createElement('canvas');
 canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
 for(const quality of [.85,.72,.6]){const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',quality));if(blob&&blob.size<=2.8*1024*1024)return blob;}
 throw Error('This photo is too large');
}
function RestPhotoUpload({disabled=false}){
 const [state,setState]=useState(''),[error,setError]=useState('');const input=useRef(null);
 async function choose(file){
  if(!file)return;setError('');setState('sending');
  try{const blob=await shrinkPhoto(file);const r=await fetch('/api/remote/rest-photo',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'image/jpeg'},body:blob,signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'Could not send the photo');setState('sent');}
  catch(e){setState('');setError(e.message==='Failed to fetch'?'Could not send the photo':e.message);}
  finally{if(input.current)input.current.value='';}
 }
 return <>
  <button onClick={()=>input.current?.click()} disabled={disabled||state==='sending'}>{t(state==='sending'?'Sending photo…':'Screen rest photo')}</button>
  <input ref={input} type="file" accept="image/*" hidden aria-label={t('Screen rest photo')} onChange={e=>choose(e.target.files?.[0])}/>
  {state==='sent'&&<p role="status" className="remote-note">{t('Photo sent. Accept it on TuneBox: Settings → Display → Background → Your own photo.')}</p>}
  {error&&<p role="alert" className="remote-error">{t(error)}</p>}
 </>;
}
function PhoneName({auto=false}){
 const [name,setName]=useState(''),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{api('/api/remote/session').then(s=>{setName(s.name||'');if(auto)setOpen(typeof s.name==='string'&&['Phone','iPhone','iPad','Android phone'].includes(s.name));}).catch(()=>{});},[]);
 return <>{!auto&&<button onClick={()=>setOpen(true)}>{t('Phone name')}</button>}{open&&<Sheet label={t('Phone name')} className="remote-name-sheet" onClose={()=>{if(!busy)setOpen(false);}}><h2>{t('Name this phone')}</h2><p>{t('Use a name you recognize in Party mode.')}</p><form onSubmit={async e=>{e.preventDefault();if(busy||!name.trim())return;setBusy(true);setError('');try{const s=await api('/api/remote/name',{name});setName(s.name);setOpen(false);}catch(e){setError(e.message);}finally{setBusy(false);}}}><input className="remote-field" aria-label={t('Phone name')} value={name} maxLength={40} autoComplete="off" onChange={e=>setName(e.target.value)}/><button disabled={busy||!name.trim()}>{t(busy?'Saving…':'Save')}</button></form>{error&&<p role="alert">{error}</p>}<button disabled={busy} onClick={()=>setOpen(false)}>{t('Later')}</button></Sheet>}</>;
}
/** Hold to repeat: a press steps once, holding keeps stepping (volume −/+). */
function useHold(action,{delay=420,every=140}={}){
 const timer=useRef(null),fn=useRef(action);fn.current=action;
 const stop=useCallback(()=>{clearTimeout(timer.current);clearInterval(timer.current);timer.current=null;},[]);
 useEffect(()=>stop,[stop]);
 return {onPointerDown:e=>{if(e.button>0)return;fn.current();timer.current=setTimeout(()=>{timer.current=setInterval(()=>fn.current(),every);},delay);},onPointerUp:stop,onPointerCancel:stop,onPointerLeave:stop,onClick:e=>{if(e.detail===0)fn.current();}};
}
/** 3.28.8: the phone may scrub where TuneBox allows it; otherwise the bar only shows where the song is. */
function SeekBar({p,disabled,act}){
 const [now,setNow]=useState(Date.now),[drag,setDrag]=useState(null);
 useEffect(()=>{if(!p.playing||!p.duration)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[p.playing,p.duration]);
 useEffect(()=>{setDrag(null);},[p.position,p.observedAt]);
 if(!p.duration)return null;
 const live=Math.max(0,Math.min(p.duration,p.position+(p.playing&&p.observedAt?Math.max(0,now-p.observedAt)/1000:0)));
 const at=drag??live,share=at/p.duration*100;
 if(!p.seekable)return <div className="remote-progress" aria-label={t('Track position')}><div><span style={{width:`${share}%`}}/></div><small><span>{clock(at)}</span><span>{clock(p.duration)}</span></small></div>;
 return <div className="remote-progress remote-seek" style={{'--at':`${share}%`}}>
  <input type="range" min={0} max={Math.round(p.duration)} step={1} value={Math.round(at)} disabled={disabled} aria-label={t('Track position')} aria-valuetext={`${clock(at)} / ${clock(p.duration)}`}
   onChange={e=>setDrag(Number(e.target.value))} onPointerUp={e=>{const v=Number(e.currentTarget.value);act('Seek','/api/remote/event',{type:'seek',position:v});}} onKeyUp={e=>{if(['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key))act('Seek','/api/remote/event',{type:'seek',position:Number(e.currentTarget.value)});}}/>
  <small><span>{clock(at)}</span><span>{clock(p.duration)}</span></small></div>;
}
const sourceNames={'music-assistant':'Music Assistant',spotify:'Spotify Connect',bluetooth:'Bluetooth',simulation:'Simulation',none:'No source'};
/** The same calm information as the "i" in the TuneBox footer, limited to what a phone may know. */
function InfoSheet({view,onClose}){
 const p=view.playback,rows=[
  ['Source',t(sourceNames[view.source]||view.source)],
  p.quality&&['Source quality',p.quality],
  p.playerName&&['Player',p.playerName],
  view.source==='music-assistant'&&['Track radio',t(p.radio?'On':'Off')],
  view.keepPlaying!==null&&view.keepPlaying!==undefined&&['Keep playing',t(view.keepPlaying?'On':'Off')],
  ['Volume',Number.isFinite(p.volume)?`${p.volume}% · ${t('limit')} ${view.volumeLimit}%`:'—'],
  p.genre?.length&&['Genre',p.genre.join(', ')],
  !view.bluetooth&&['Queue',p.upcoming?t(p.upcoming===1?'1 song waiting':'{count} songs waiting').replace('{count}',p.upcoming):t('Nothing is waiting in the queue')],
  ['Software',release.label],
 ].filter(Boolean);
 return <Sheet label={t('Playback information')} onClose={onClose} className="remote-info"><h2>{t('Playback information')}</h2><dl>{rows.map(([k,v])=><div key={k}><dt>{t(k)}</dt><dd>{v}</dd></div>)}</dl><button onClick={onClose}>{t('Close')}</button></Sheet>;
}
/** A bottom sheet that slides up over a dimmed page; tapping the dim closes it. */
function Sheet({label,onClose,className='',children}){
 useEffect(()=>{const key=e=>{if(e.key==='Escape')onClose?.();};addEventListener('keydown',key);return()=>removeEventListener('keydown',key);},[onClose]);
 return <div className="remote-scrim" onPointerDown={e=>{if(e.target===e.currentTarget)onClose?.();}}><div className={'remote-sheet remote-bottom '+className} role="dialog" aria-modal="true" aria-label={label}>{children}</div></div>;
}
/** Start track radio from the song that plays now (Music Assistant). Waiting songs need a choice first. */
function RadioAction({view,disabled,act}){
 const [ask,setAsk]=useState(null),[note,setNote]=useState('');
 if(!view.radioAvailable)return null;
 const start=async confirmReplace=>{setAsk(null);setNote('');const done=await act('Start track radio','/api/remote/radio',{confirmReplace});if(done?.queueChoice)setAsk(done);else if(done)setNote(t('Track radio started'));};
 return <>
  <button className="remote-chip" data-on={view.playback.radio||undefined} disabled={disabled} onClick={()=>start(false)}><Icon name="track-radio" size={22}/>{t(view.playback.radio?'Radio':'Start track radio')}</button>
  {note&&<span className="remote-chip-note" role="status">{note}</span>}
  {ask&&<Sheet label={t('Music is waiting in the queue')} onClose={()=>setAsk(null)}><p><strong>{t('Music is waiting in the queue')}</strong></p><p>{(ask.upcoming===1?t('1 track is queued after the current one.'):t('{count} tracks are queued after the current one.').replace('{count}',ask.upcoming))}</p><button className="remote-danger" onClick={()=>start(true)}>{t('Replace and start track radio')}</button><button onClick={()=>setAsk(null)}>{t('Cancel')}</button></Sheet>}
 </>;
}
const likeLabels={saved:'Saved',pending:'Saving…',no_match:'Recording not found',ambiguous:'Recording is ambiguous',authentication_required:'Sign in again',unavailable:'Account unavailable',timeout:'Save not confirmed',not_confirmed:'Save not confirmed',failed:'Save failed'};
/** 3.30.1: the same add-only Like as the heart on TuneBox. Only an owner phone may press it; guests see it greyed. */
function LikeAction({view,owner,disabled,act}){
 const like=view.like,[waiting,setWaiting]=useState(false);
 useEffect(()=>{setWaiting(false);},[like?.key,like?.state]);
 if(!like)return null;
 const saved=like.state==='liked',pending=waiting||like.state==='pending';
 const details=['partial','error','interrupted'].includes(like.state)?(like.accounts||[]).map(a=>({spotify:'Spotify',tidal:'Tidal'}[a.domain]||'Music')+': '+t(likeLabels[a.state]||'Save not confirmed')).join(' · '):'';
 return <>
  <button className="remote-chip remote-like" data-on={saved||undefined} aria-pressed={saved} aria-busy={pending} aria-label={t(saved?'Song liked in linked accounts':'Like this song')} title={owner?undefined:t('Only the owner\'s phone can do this.')} disabled={!owner||disabled||pending||saved}
   onClick={async()=>{setWaiting(true);const done=await act('Like','/api/remote/like',{key:like.key,target:view.controlTarget});if(!done)setWaiting(false);}}><Icon name="heart" size={22}/>{t(pending?'Saving…':saved?'Liked':'Like')}</button>
  {details&&<span className="remote-chip-note" role="status">{details}</span>}
 </>;
}
/** 3.30.1: rest the TuneBox screen now (or wake it), like a short press of its button. Music keeps playing.
 * 3.30.3: or turn the screen off completely (backlight off, as screen preservation does). A touch on TuneBox wakes it. */
function RestAction({view,owner,disabled,act}){
 const resting=view.display?.awake===false,off=view.display?.off===true,locked=!owner||disabled,title=owner?undefined:t('Only the owner\'s phone can do this.');
 return <>
  <button className="remote-chip remote-rest" data-on={resting&&!off||undefined} aria-pressed={resting&&!off} title={title} disabled={locked} onClick={()=>act(resting?'Wake screen':'Rest screen','/api/remote/display',{action:resting?'wake':'rest'})}><Icon name={resting?'sun':'moon'} size={22}/>{t(resting?'Wake screen':'Rest screen')}</button>
  {!off&&<button className="remote-chip remote-screen-off" title={title} disabled={locked} onClick={()=>act('Screen off','/api/remote/display',{action:'off'})}><Icon name="power" size={22}/>{t('Screen off')}</button>}
  {off&&<span className="remote-chip-note" role="status">{t('The screen is off. Music keeps playing.')}</span>}
 </>;
}
/** 3.30.9: the tick check from an owner phone: start it, tap at every tick, and read the short result. */
const tickSummary={likely:'Found a cause. See the details on TuneBox: Settings → Sound.',possible:'A possible cause was found. See TuneBox: Settings → Sound.',none:'No tick coincided with anything TuneBox measures: most likely electrical, not the software.','no-ticks':'No ticks were marked.'};
function TickCard({view,owner,disabled,act,compact=false}){
 const check=view.tickCheck,[left,setLeft]=useState(check?.secondsLeft||0);
 useEffect(()=>{setLeft(check?.secondsLeft||0);if(check?.state!=='running')return;const started=Date.now(),from=check.secondsLeft;const timer=setInterval(()=>setLeft(Math.max(0,from-Math.floor((Date.now()-started)/1000))),1000);return()=>clearInterval(timer);},[check?.state,check?.secondsLeft]);
 if(!check||compact&&check.state!=='running')return null;
 const locked=!owner||disabled,title=owner?undefined:t('Only the owner\'s phone can do this.');
 if(check.state==='running')return <section className="remote-ticks" data-running aria-label={t('Find ticks')}>
  <button className="remote-tick-mark" title={title} disabled={!owner} onClick={()=>act('Tick','/api/remote/ticks',{action:'mark'})}>{t('I hear a tick')}</button>
  <p role="status">{t('{n} ticks marked · {s} s left').replace('{n}',check.ticks).replace('{s}',left)}</p>
  {!compact&&<button title={title} disabled={locked} onClick={()=>act('Stop','/api/remote/ticks',{action:'stop'})}>{t('Stop and show the result')}</button>}
 </section>;
 return <section className="remote-ticks" aria-label={t('Find ticks')} data-locked={!owner||undefined}>
  <h3>{t('Find ticks')}</h3>
  {check.summary?<p role="status">{t(tickSummary[check.summary]||'')}</p>:<p>{t('Play music softly. TuneBox measures for 3 minutes; tap the button every time you hear a tick. Nothing about the sound changes.')}</p>}
  <button title={title} disabled={locked} onClick={()=>act('Find ticks','/api/remote/ticks',{action:'start'})}>{t(check.summary?'Measure again':'Start the tick check')}</button>
 </section>;
}
/** 3.30.2: Play along with a playing room, or leave the group, from an owner phone (the same confirmed join as TuneBox). */
function RoomsCard({view,owner,disabled,act}){
 const rooms=view.rooms,[note,setNote]=useState('');
 if(!rooms)return null;
 const locked=!owner||disabled||rooms.busy||!rooms.controlEnabled;
 return <section className="remote-rooms" aria-label={t('Rooms')} data-locked={!owner||undefined}>
  <h2><Icon name="rooms" size={22}/>{t('Rooms')}</h2>
  {rooms.joined?<><p>{t('TuneBox plays along with {room}.').replace('{room}',rooms.joined.name)}</p><button disabled={locked} title={owner?undefined:t('Only the owner\'s phone can do this.')} onClick={async()=>{setNote('');if(await act('Leave group','/api/remote/rooms',{action:'leave',revision:rooms.revision}))setNote(t('Left the group'));}}>{t('Leave group')}</button></>
  :rooms.leading?<p>{t('TuneBox leads a group.')}</p>
  :rooms.targets.length?<>{rooms.targets.map(room=><div key={room.id} className="remote-room"><span><strong>{room.name}</strong>{(room.title||room.artist)&&<small>{[room.title,room.artist].filter(Boolean).join(' · ')}</small>}{room.stopOwn&&<small>{t('TuneBox stops its own music first.')}</small>}</span><button disabled={locked||!rooms.volumeReady} title={owner?undefined:t('Only the owner\'s phone can do this.')} aria-label={t('Play along with {room}').replace('{room}',room.name)} onClick={async()=>{setNote('');if(await act('Play along','/api/remote/rooms',{action:'join',targetId:room.id,revision:rooms.revision}))setNote(t('Playing along'));}}>{t('Play along')}</button></div>)}{!rooms.volumeReady&&<p className="remote-note">{t('Lower the TuneBox volume before playing along.')}</p>}</>
  :<p className="remote-note">{t('Nothing else is playing that TuneBox can join.')}</p>}
  {note&&<p className="remote-note" role="status">{note}</p>}
 </section>;
}
/** 3.30.2: the TuneBox look and crossfade from an owner phone. Sound/EQ stays on TuneBox (amplifier safety). */
function LookSettings({view,owner,disabled,act}){
 const look=view.look||{},[fade,setFade]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{if(view.mode!=='music-assistant')return;let live=true;api('/api/remote/crossfade').then(v=>{if(live)setFade(v);}).catch(()=>{if(live)setFade({supported:false});});return()=>{live=false;};},[view.mode]);
 const saveFade=async patch=>{if(!fade?.supported||busy)return;setBusy(true);setError('');try{setFade(await api('/api/remote/crossfade',{enabled:fade.enabled,seconds:fade.seconds??fade.min,...(fade.mode?{mode:fade.mode}:{}),...patch}));}catch(e){setError(e.message);}finally{setBusy(false);}};
 const locked=!owner||disabled,step=fade?.step||1,secs=Number.isFinite(fade?.seconds)?fade.seconds:fade?.min;
 return <>
  <h3>{t('TuneBox look')}</h3>
  <div className="remote-menu remote-look" data-locked={!owner||undefined}>
   <div className="remote-segment" role="radiogroup" aria-label={t('Sound visualizer')}><span>{t('Sound visualizer')}</span>{[['off','Off'],['light','Lights'],['meters','Meters'],['spectrum','Spectrum']].map(([id,label])=><button key={id} role="radio" aria-checked={look.visualizer===id} disabled={locked} onClick={()=>act('Sound visualizer','/api/remote/look',{visualizer:id})}>{t(label)}</button>)}</div>
   <button role="switch" aria-checked={look.effects===true} disabled={locked} onClick={()=>act('Retro ride','/api/remote/look',{effects:!look.effects})}>{t('Retro ride')}: {t(look.effects?'On':'Off')}</button>
   {view.mode==='music-assistant'&&(fade?.supported?<>
    <button role="switch" aria-checked={fade.enabled} disabled={locked||busy} onClick={()=>saveFade({enabled:!fade.enabled})}>{t('Crossfade')}: {t(fade.enabled?'On':'Off')}{fade.enabled&&Number.isFinite(secs)?` · ${secs} s`:''}</button>
    {fade.enabled&&<div className="remote-stepper"><button aria-label={t('Shorter crossfade')} disabled={locked||busy||secs<=fade.min} onClick={()=>saveFade({seconds:Math.max(fade.min,Math.round((secs-step)*10)/10)})}>−</button><output>{secs} s</output><button aria-label={t('Longer crossfade')} disabled={locked||busy||secs>=fade.max} onClick={()=>saveFade({seconds:Math.min(fade.max,Math.round((secs+step)*10)/10)})}>+</button></div>}
    {fade.scope==='all-players'&&<p className="remote-note">{t('Applies to all Music Assistant players.')}</p>}
   </>:fade&&<p className="remote-note">{t('Crossfade is not available on this Music Assistant.')}</p>)}
   <p className="remote-note">{t('Sound and equalizer stay on TuneBox itself, so the amplifier is only changed there.')}</p>
   {error&&<p role="alert" className="remote-error">{t(error)}</p>}
  </div>
 </>;
}
function QueueList({view,owner,disabled,act}){
 const p=view.playback,[note,setNote]=useState(''),list=useRef(null);
 const locked=Number.isInteger(p.locked)?p.locked:0;
 const drag=useQueueDrag({items:p.queue||[],listRef:list,firstMovable:locked,disabled:disabled||!owner||!view.queueEditable,onMove:(id,shift)=>{setNote('');return act('Move','/api/remote/queue',{action:'move',id,shift,...(view.controlTarget?{target:view.controlTarget}:{})});}});
 if(view.bluetooth)return <section className="remote-queue" aria-label={t('Queue')}><h2>{t('Queue')}</h2><p className="remote-note">{t('Bluetooth is playing. Choose and skip music on the connected phone; volume works here.')}</p></section>;
 return <section className="remote-queue" aria-label={t('Queue')}><h2>{t('Queue')}</h2>
  <p className="remote-queue-count">{p.upcoming?t(p.upcoming===1?'1 song waiting':'{count} songs waiting').replace('{count}',p.upcoming):t('Nothing is waiting in the queue')}{p.queueLeft>=60&&<span className="remote-queue-left">{' · '+t('{time} left').replace('{time}',p.queueLeft>=3600?`${Math.floor(p.queueLeft/3600)} h ${Math.round(p.queueLeft%3600/60)} min`:`${Math.round(p.queueLeft/60)} min`)}</span>}</p>
  {/* 3.30.4: a balanced shuffle of the waiting songs (owner phones), written to Music Assistant's queue. */}
  {view.queueEditable&&p.queue?.length>1&&<button className="remote-chip remote-shuffle" title={owner?undefined:t('Only the owner\'s phone can do this.')} disabled={disabled||!owner} onClick={async()=>{setNote('');if(await act('Shuffle the queue','/api/remote/queue',{action:'shuffle',...(view.controlTarget?{target:view.controlTarget}:{})}))setNote(t('Shuffled: artists and albums are spread out, songs you just heard come last.'));}}><Icon name="shuffle" size={22}/>{t('Shuffle the queue')}</button>}
  {p.queue?.length>0&&<ol ref={list} className="remote-results remote-queue-list">{drag.ordered.map((item,i)=><li data-queue-row {...(owner&&!disabled&&view.queueEditable&&item.id&&i>=locked?drag.row(i,item):{})} key={(item.id||i)+item.title}>{item.artwork?<img src={item.artwork} alt=""/>:<span className="remote-thumb"><Icon name="playing" size={22}/></span>}<span className="remote-result-text"><strong>{item.title}</strong>{item.artist&&<small>{item.artist}</small>}</span>
   {/* 3.30.5: hold the three lines and drag to move a waiting song (owner phones). */}
   {view.queueEditable&&item.id&&i<locked&&<span className="remote-icon remote-grip" aria-hidden="true" title={t('This song is already on its way. It keeps its place.')}/>}
   {view.queueEditable&&item.id&&i>=locked&&<button className="remote-icon remote-grip" aria-label={t('Hold and drag to move')+': '+item.title} title={owner?undefined:t('Only the owner\'s phone can do this.')} disabled={disabled||!owner} {...drag.grip(i,item)}><Icon name="grip" size={22}/></button>}
   {/* 3.30.2: play a waiting song now (any phone, like skipping); removing it is for owner phones. */}
   {view.queueEditable&&item.id&&<span className="remote-queue-actions">
    <button className="remote-icon" aria-label={t('Play this song')+': '+item.title} disabled={disabled} onClick={async()=>{setNote('');await act('Play this song','/api/remote/queue',{action:'play',id:item.id,...(view.controlTarget?{target:view.controlTarget}:{})});}}><Icon name="play" size={22}/></button><button className="remote-icon" aria-label={t('Remove from queue')+': '+item.title} title={owner?undefined:t('Only the owner\'s phone can do this.')} disabled={disabled||!owner} onClick={async()=>{setNote('');if(await act('Remove from queue','/api/remote/queue',{action:'remove',id:item.id,...(view.controlTarget?{target:view.controlTarget}:{})}))setNote(t('Removed from the queue'));}}><Icon name="close" size={20}/></button></span>}
  </li>)}</ol>}
  {note&&<p className="remote-note" role="status">{note}</p>}
 </section>;
}
const tabs=[['now','Now Playing','playing'],['queue','Queue','queue'],['search','Search','search'],['more','More','settings']];
function Player({view,owner,pending,volumePending,error,online,act,onUnpaired}){
 const p=view.playback,bt=view.bluetooth,disabled=!!pending||!online,volumeKnown=Number.isFinite(p.volume);
 const volumeDisabled=view.outputId?!online:disabled;
 const [leave,setLeave]=useState(false),[info,setInfo]=useState(false),[tab,setTab]=useState(()=>{try{return sessionStorage.getItem('tunebox-remote-tab')||'now';}catch{return 'now';}});
 useEffect(()=>{try{sessionStorage.setItem('tunebox-remote-tab',tab);}catch{}},[tab]);
 useTuneBoxStyle(view.style);
 const level=useRef(p.volume);level.current=p.volume;
 const step=delta=>{const v=level.current;if(!Number.isFinite(v))return;const next=Math.max(0,Math.min(view.volumeLimit,v+delta));if(next===v)return;level.current=next;act(delta>0?'Volume up':'Volume down','/api/remote/event',{type:'volume',value:next});};
 const down=useHold(()=>step(-1)),up=useHold(()=>step(1));
 const share=volumeKnown&&view.volumeLimit?Math.min(100,p.volume/view.volumeLimit*100):0;
 return <main className="remote remote-app" aria-busy={!!pending} data-tab={tab}>
  <header className="remote-top"><strong>TuneBox</strong><span className={online?'remote-online':'remote-offline'} role="status">{online?(p.playerName||t('Paired with TuneBox')):t('Reconnecting to TuneBox…')}</span><button className="remote-icon" aria-label={t('Playback information')} onClick={()=>setInfo(true)}><Icon name="info" size={24}/></button></header>
  <Notifications items={view.notifications}/>
  {p.artwork&&<div className="remote-backdrop" aria-hidden="true"><div key={p.artwork} style={{backgroundImage:`url("${p.artwork.replace(/["\\]/g,'')}")`}}/></div>}
  <div className="remote-page" key={tab}>
  {tab==='now'&&<>
   <TickCard view={view} owner={owner} disabled={disabled} act={act} compact/>
   <section className="remote-now" aria-label={p.title||t('Nothing is playing')} data-playing={p.playing||undefined}>
    <div className="remote-art">{p.artwork?<img src={p.artwork} alt=""/>:<Icon name="playing" size={64}/>}</div>
    <h1>{p.title||t('Nothing is playing')}</h1>{p.artist&&<p>{p.artist}</p>}{p.album&&<p className="remote-album">{p.album}</p>}
    {p.quality&&<p className="remote-quality">{p.quality}</p>}
    <SeekBar p={p} disabled={disabled||bt} act={act}/>
   </section>
   {bt&&<p className="remote-note">{t('Bluetooth is playing. Choose and skip music on the connected phone; volume works here.')}</p>}
   <section className="remote-transport">
    <button aria-label={t('Previous')} disabled={disabled||bt||view.source==='spotify'&&!p.capabilities?.includes('previous')} onClick={()=>act('Previous','/api/remote/event',{type:'previous'})}><Icon name="previous" size={34}/></button>
    <button className="remote-main" aria-label={t(p.playing?'Pause':'Play')} disabled={disabled||bt||view.source==='spotify'&&!p.capabilities?.includes(p.playing?'pause':'play')} onClick={()=>act(p.playing?'Pause':'Play','/api/remote/event',{type:p.playing?'pause':'play'})}><Icon name={p.playing?'pause':'play'} size={44}/></button>
    <button aria-label={t('Next')} disabled={disabled||bt||view.source==='spotify'&&!p.capabilities?.includes('next')} onClick={()=>act('Next','/api/remote/event',{type:'next'})}><Icon name="next" size={34}/></button>
   </section>
   <section className="remote-volume" aria-label={t('Volume')} aria-busy={volumePending}>
    <button aria-label={t('Volume down')} disabled={volumeDisabled||!volumeKnown||p.volume<=0} {...down}><Icon name="volume-down" size={26}/></button>
    <div className="remote-level"><div role="meter" aria-label={t('Volume')} aria-valuemin={0} aria-valuemax={view.volumeLimit} aria-valuenow={volumeKnown?p.volume:0}><span style={{width:`${share}%`}}/></div><small><b>{volumeKnown?`${p.volume}%`:'—'}</b> · {t('limit')} {view.volumeLimit}%</small></div>
    <button aria-label={t('Volume up')} disabled={volumeDisabled||!volumeKnown||p.volume>=view.volumeLimit} {...up}><Icon name="volume-up" size={26}/></button>
    {(!bt||view.outputId)&&<button className="remote-mute" aria-pressed={p.muted} aria-label={t(p.muted?'Unmute':'Mute')} disabled={volumeDisabled} onClick={()=>act('Mute','/api/remote/event',{type:'mute',value:!p.muted})}><Icon name={p.muted?'mute':'volume'} size={26}/></button>}
   </section>
   <div className="remote-chips"><LikeAction view={view} owner={owner} disabled={disabled} act={act}/><RadioAction view={view} disabled={disabled} act={act}/><RestAction view={view} owner={owner} disabled={disabled} act={act}/></div>
   <RoomsCard view={view} owner={owner} disabled={disabled} act={act}/>
   {!owner&&<p className="remote-guest-note">{t('Guests control the music. The owner can like songs, rest the screen and change settings.')}</p>}
   {p.next&&<section className="remote-next" aria-label={t('Up next')}><div><small>{t('Up next')}</small><strong>{p.next.title}</strong>{p.next.artist&&<span>{p.next.artist}</span>}</div><button className="remote-icon" aria-label={t('Show queue')} onClick={()=>setTab('queue')}><Icon name="queue" size={22}/></button></section>}
  </>}
  {tab==='queue'&&<QueueList view={view} owner={owner} disabled={disabled} act={act}/>}
  {tab==='search'&&<Search view={view} disabled={disabled} act={act}/>}
  {tab==='more'&&<section className="remote-more-page" aria-label={t('More')}><h2>{t('More')}</h2><p className="remote-role-badge" data-role={owner?'owner':'guest'}>{t(owner?'Owner phone':'Guest phone')}</p><div className="remote-menu"><PhoneName/></div><h3>{t('TuneBox settings')}</h3><div className="remote-menu" data-locked={!owner||undefined}>{view.keepPlaying!==null&&view.keepPlaying!==undefined&&<button role="switch" aria-checked={view.keepPlaying} disabled={!owner||disabled} onClick={()=>act('Keep playing','/api/remote/keep-playing',{enabled:!view.keepPlaying})}>{t('Keep playing')}: {t(view.keepPlaying?'On':'Off')}</button>}<Invite disabled={!owner}/><RestPhotoUpload disabled={!owner}/></div><LookSettings view={view} owner={owner} disabled={disabled} act={act}/><TickCard view={view} owner={owner} disabled={disabled} act={act}/>{!owner&&<p className="remote-guest-note">{t('On TuneBox, the owner can make this phone an owner phone: Settings → Connections → Phone remote.')}</p>}<div className="remote-menu"><button className="remote-danger-link" onClick={()=>setLeave(true)}>{t('Unpair this phone')}</button></div></section>}
  </div>
  <p className="remote-status" role={error?'alert':'status'} aria-live="polite">{error||(pending||volumePending?<><span className="remote-spinner" aria-hidden="true"/>{t('Working…')}</>:'')}</p>
  <nav className="remote-tabs" aria-label={t('Remote sections')}>{tabs.map(([id,label,icon])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>setTab(id)}><Icon name={icon} size={24}/><span>{t(label)}</span>{id==='queue'&&p.upcoming>0&&<i className="remote-badge">{p.upcoming>99?'99+':p.upcoming}</i>}</button>)}</nav>
  {tab!=='more'&&<PhoneName auto/>}
  {info&&<InfoSheet view={view} onClose={()=>setInfo(false)}/>}
  {leave&&<Sheet label={t('Unpair this phone')} onClose={()=>setLeave(false)}><p>{t('Unpair this phone? You need a new QR code to pair again.')}</p><button onClick={()=>setLeave(false)}>{t('Cancel')}</button><button className="remote-danger" onClick={async()=>{await api('/api/remote/leave',{}).catch(()=>{});onUnpaired();}}>{t('Unpair')}</button></Sheet>}
 </main>;
}

function Search({view,disabled,act}){
 const [choice,setChoice]=useState(null);
 const pick=async how=>{const c=choice;setChoice(null);if(!c||how==='cancel')return;const done=await act(how==='next'?'Play next':how==='add'?'Add to queue':'Play now','/api/remote/play',{id:c.item.id,option:how,...(how==='replace'?{confirmReplace:true}:{})});if(done&&!done.queueChoice)setNotice(t(how==='replace'?'Playing now':how==='next'?'Plays after the current track':'Added to the queue'));};
 const [query,setQuery]=useState(''),[result,setResult]=useState(null),[searching,setSearching]=useState(false),[notice,setNotice]=useState(''),[failed,setFailed]=useState(false);
 const run=async(offset=0)=>{const q=query.trim();if(!q||searching)return;setSearching(true);setNotice('');setFailed(false);
  try{const value=await api(`/api/remote/search?q=${encodeURIComponent(q)}&offset=${offset}`);setResult(old=>({q,items:offset&&old?.q===q?[...old.items,...value.items]:value.items,hasMore:value.hasMore,next:offset+value.items.length}));}
  catch(e){setFailed(true);setNotice(e.message);}finally{setSearching(false);}};
 if(!view.searchAvailable)return <section className="remote-search"><h2>{t('Search music')}</h2><p className="remote-note">{t('Search needs a connected Music Assistant.')}</p></section>;
 return <section className="remote-search" aria-busy={searching}>
  <h2>{t('Search music')}</h2>
  <form role="search" onSubmit={e=>{e.preventDefault();run(0);}}><input type="search" enterKeyHint="search" maxLength={120} aria-label={t('Search music')} placeholder={t('Song, artist, album or playlist')} value={query} onChange={e=>setQuery(e.target.value)}/><button disabled={searching||!query.trim()} aria-label={t('Search')}>{searching?<span className="remote-spinner" aria-hidden="true"/>:<Icon name="search" size={24}/>}</button></form>
  <p role={failed?'alert':'status'} className="remote-status">{searching?t('Searching…'):notice}</p>
  {result&&(result.items.length?<ul className="remote-results">{result.items.map(item=><li key={item.id}>
   {item.artwork?<img src={item.artwork} alt=""/>:<span className="remote-thumb"><Icon name="library" size={24}/></span>}
   <span className="remote-result-text"><strong>{item.name}</strong><small>{[t(item.type||''),item.artist].filter(Boolean).join(' · ')}</small></span>
   {item.type!=='artist'&&item.available&&<span className="remote-result-actions"><button disabled={disabled} onClick={async()=>{const done=await act('Play now','/api/remote/play',{id:item.id,option:'replace'});if(done?.queueChoice)setChoice({item,upcoming:done.upcoming});else if(done)setNotice(t('Playing now'));}}>{t('Play now')}</button><button disabled={disabled} onClick={async()=>{if(await act('Add to queue','/api/remote/play',{id:item.id,option:'add'}))setNotice(t('Added to the queue'));}}>{t('Add to queue')}</button></span>}
  </li>)}</ul>:<p>{t('No results')}</p>)}
  {choice&&<div className="remote-sheet" role="dialog" aria-modal="true" aria-label={t('Music is waiting in the queue')}><p><strong>{t('Music is waiting in the queue')}</strong></p><p>{(choice.upcoming===1?t('1 track is queued after the current one.'):t('{count} tracks are queued after the current one.').replace('{count}',choice.upcoming))}</p><button onClick={()=>pick('next')}>{t('Play next')}</button><button onClick={()=>pick('add')}>{t('Add to the end')}</button><button className="remote-danger" onClick={()=>pick('replace')}>{t('Replace the queue')}</button><button onClick={()=>pick('cancel')}>{t('Cancel')}</button></div>}
  {result?.hasMore&&<button className="remote-more" disabled={searching} onClick={()=>run(result.next)}>{t('More results')}</button>}
  {!result&&<Browse disabled={disabled} act={act} onNotice={setNotice} onChoice={setChoice}/>}
 </section>;
}
const browseKinds=[['playlists','Playlists','queue'],['albums','Albums','library'],['artists','Artists','speaker'],['radios','Radio','radio'],['favourites','Favourites','heart']];
/** 3.30.2: browse the Music Assistant library on the phone: playlists, albums, artists, radio and favourite songs. */
function Browse({disabled,act,onNotice,onChoice}){
 const [kind,setKind]=useState(null),[stack,setStack]=useState([]),[page,setPage]=useState(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const parent=stack.at(-1)||null;
 const load=async(offset=0)=>{if(!kind)return;setLoading(true);setError('');
  const type=kind==='favourites'?'tracks':kind,query=new URLSearchParams({type,offset:String(offset),...(kind==='favourites'?{favorite:'true'}:{}),...(parent?{parent:parent.id}:{})});
  try{const value=await api('/api/remote/browse?'+query);setPage(old=>({items:offset&&old?[...old.items,...value.items]:value.items,hasMore:value.hasMore,next:offset+value.items.length}));}
  catch(e){setError(e.message);}finally{setLoading(false);}};
 useEffect(()=>{setPage(null);load(0);},[kind,parent?.id]);
 const play=async item=>{const done=await act('Play now','/api/remote/play',{id:item.id,option:'replace'});if(done?.queueChoice)onChoice({item,upcoming:done.upcoming});else if(done)onNotice(t('Playing now'));};
 return <section className="remote-browse" aria-label={t('Browse')} aria-busy={loading}>
  <h2>{t('Browse')}</h2>
  <div className="remote-browse-kinds" role="group" aria-label={t('Browse')}>{browseKinds.map(([id,label,icon])=><button key={id} aria-pressed={kind===id} onClick={()=>{setStack([]);setKind(id);}}><Icon name={icon} size={20}/>{t(label)}</button>)}</div>
  {parent&&<button className="remote-browse-back" onClick={()=>setStack(s=>s.slice(0,-1))}><Icon name="back" size={20}/>{t('Back')} · {parent.name}</button>}
  {loading&&!page&&<p role="status"><span className="remote-spinner" aria-hidden="true"/>{t('Loading…')}</p>}
  {error&&<p role="alert" className="remote-error">{t(error)}</p>}
  {page&&(page.items.length?<ul className="remote-results">{page.items.map(item=><li key={item.id}>
   {item.artwork?<img src={item.artwork} alt=""/>:<span className="remote-thumb"><Icon name="library" size={24}/></span>}
   <span className="remote-result-text"><strong>{item.name}</strong><small>{[t(item.type||''),item.artist].filter(Boolean).join(' · ')}</small></span>
   <span className="remote-result-actions">{['album','artist','playlist'].includes(item.type)&&<button onClick={()=>setStack(s=>[...s,{id:item.id,name:item.name}])}>{t('Open')}</button>}{item.type!=='artist'&&item.available!==false&&<button disabled={disabled} onClick={()=>play(item)}>{t('Play now')}</button>}{item.type!=='artist'&&item.available!==false&&<button disabled={disabled} onClick={async()=>{if(await act('Add to queue','/api/remote/play',{id:item.id,option:'add'}))onNotice(t('Added to the queue'));}}>{t('Add to queue')}</button>}</span>
  </li>)}</ul>:<p>{t('Nothing here yet')}</p>)}
  {page?.hasMore&&<button className="remote-more" disabled={loading} onClick={()=>load(page.next)}>{t('Load more')}</button>}
 </section>;
}

installPressFeedback();
createRoot(document.getElementById('remote')).render(<Remote/>);
