import React,{useEffect,useRef,useState} from 'react';
import {WizardShell} from './WizardShell.jsx';
import {Sheet} from './Sheet.jsx';
import {Modal} from './Modal.jsx';
import {QrCode} from './NetworkWizard.jsx';
import {useDeviceUpdates} from './DeviceUpdates.jsx';
import {setupApi} from './setup-api.js';
import {tr} from '../shared/i18n.js';
import {listeningSource} from '../shared/listening-sources.js';

export function SpotifyWizard({snapshot,offline,onClose,onComplete}){
 const device=useDeviceUpdates(),[info,setInfo]=useState(null),[link,setLink]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[confirm,setConfirm]=useState(false),active=useRef(true);
 const token=device.info?.controlToken;
 useEffect(()=>{let stopped=false,timer;active.current=true;const read=async()=>{try{const value=await device.action('spotify-status');if(!stopped){setInfo(value);setNotice(value.software?.error||'');}}catch(e){if(!stopped)setNotice(e.message);}finally{if(!stopped)timer=setTimeout(read,3000);}};read();return()=>{stopped=true;active.current=false;clearTimeout(timer);};},[]);
 async function phone(){setBusy(true);setNotice('Preparing phone setup…');try{const value=await setupApi('/api/sources/spotify-link',token,{});if(active.current){setLink(value);setNotice('Phone setup ready. Scan the code.');}}catch(e){if(active.current)setNotice(e.message);}finally{if(active.current)setBusy(false);}}
 async function select(){const target=confirm;setConfirm(false);setBusy(true);setNotice(target==='spotify'?'Switching local audio to Spotify…':'Stopping Spotify audio…');try{await setupApi('/api/sources/select',token,{source:target,confirmed:true});if(target==='spotify')onComplete();else setNotice('Spotify stopped. You can update its setup.');}catch(e){setNotice(e.message);}finally{setBusy(false);}}
 const ready=info?.installed&&info?.configured,installing=info?.software?.kind==='spotify'&&info.software.busy;
 return <WizardShell title="Spotify Connect setup" steps={['Your software and key','Choose TuneBox in Spotify','Listen']} step={snapshot.spotify?.connected?2:ready?1:0} busy={busy} statusBusy={installing} notice={notice|| (installing?'Installing Spotify audio support…':'')} onClose={onClose} onSkip={onClose} onNext={onComplete} nextLabel="Return to setup">
  <h3>{tr('Listen without a Music Assistant server')}</h3><p>{tr('Set up your own Spotify Soloist key and official ARM64 Linux download on a phone. Your key stays on TuneBox and is never shown in logs.')}</p>
  {!info?.supported&&<p role="alert">{tr('Install the current TuneBox device services before setting up Spotify.')}</p>}
  <button disabled={offline||busy||!token||!info?.supported||installing||snapshot.spotify?.active} aria-busy={busy} onClick={phone}>{tr(ready?'Update Spotify software or key':'Set up with your phone')}</button>
  {snapshot.spotify?.active&&<button disabled={busy||offline} onClick={()=>setConfirm('music-assistant')}>{tr('Stop Spotify audio')}</button>}
  {link&&<section className="source-phone-setup"><QrCode value={link.url} label="Spotify setup on your phone"/><div><p>{tr('Scan this code on the same Wi-Fi. The setup link expires after 15 minutes. Keep this screen open to follow progress.')}</p><p>{tr('On your phone: get your own key, choose the official download, then confirm installation. You can finish later.')}</p></div></section>}
  {installing&&<progress aria-label={tr('Spotify software installation')}/>}
  {ready&&<><p>{tr('Spotify is configured. Select this input, then open Spotify on your phone and choose TuneBox from the device list.')}</p><button disabled={busy||offline||snapshot.spotify?.active} onClick={()=>setConfirm('spotify')}>{tr(snapshot.spotify?.active?'Spotify input selected':'Use Spotify Connect')}</button></>}
  <p>{tr('The TuneBox volume controls always adjust this amplifier. Music Assistant and Bluetooth remain configured for later.')}</p>
  {confirm&&<Modal label={confirm==='spotify'?"Switch to Spotify Connect":"Stop Spotify audio"}><h3>{tr(confirm==='spotify'?'Switch to Spotify Connect?':'Stop Spotify audio?')}</h3><p>{tr('Local playback pauses and the amplifier starts at zero. Other rooms keep playing. If TuneBox is grouped, leave only TuneBox from its group first.')}</p><button onClick={()=>setConfirm(false)}>{tr('Not now')}</button><button onClick={select}>{tr('Switch source')}</button></Modal>}
 </WizardShell>;
}

export function SourcePicker({snapshot,onClose,onSetup,offline=false}){
 const device=useDeviceUpdates(),[next,setNext]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),source=listeningSource(snapshot),configured={spotify:snapshot.spotify?.installed&&snapshot.spotify?.configured,bluetooth:snapshot.bluetooth?.supported,'music-assistant':!!snapshot.musicAssistant?.serverUrl};
 async function select(){setBusy(true);setError('');try{await setupApi('/api/sources/select',device.info?.controlToken,{source:next,confirmed:true});onClose();}catch(e){setError(e.message);}finally{setBusy(false);setNext(null);}}
 return <Sheet label="Music sources" onCancel={onClose}><header><small>DAW TuneBox</small><h2>{tr('Music sources')}</h2></header><div className="tb-sheet-body source-options">
  {[['spotify','Spotify Connect','spotify'],['bluetooth','Bluetooth','bluetooth'],['music-assistant','Music Assistant','music']].map(([id,title,journey])=><article key={id}><h3>{tr(title)}</h3><p>{tr(source===id?'Selected source':'Configured connections stay available when another input is selected.')}</p><button disabled={busy||offline||source===id||!configured[id]} onClick={()=>setNext(id)}>{tr('Use this source')}</button><button disabled={busy} onClick={()=>onSetup(journey)}>{tr('Set up')}</button></article>)}
  <article><h3>{tr('Music Assistant on TuneBox')}</h3><p>{tr('Install a local library and multiroom server after checking available capacity.')}</p><button disabled={busy} onClick={()=>onSetup('music-local')}>{tr('Set up local server')}</button></article>
 </div><footer><p role="status" aria-live="polite">{busy&&<span className="ui-spinner"/>}{tr(busy?'Switching audio source…':error)}</p>{['spotify','bluetooth'].includes(source)&&<button disabled={busy||offline} onClick={()=>setNext('music-assistant')}>{tr('Stop this input')}</button>}<button disabled={busy} onClick={onClose}>{tr('Close')}</button></footer>
 {next&&<Modal label="Switch music source"><h3>{tr('Switch music source?')}</h3><p>{tr('Local playback pauses and the amplifier starts at zero. Other rooms keep playing. If TuneBox is grouped, leave only TuneBox from its group first.')}</p><button disabled={busy} onClick={()=>setNext(null)}>{tr('Not now')}</button><button disabled={busy} aria-busy={busy} onClick={select}>{tr('Switch source')}</button></Modal>}
 </Sheet>;
}
