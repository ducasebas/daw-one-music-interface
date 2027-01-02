import {SongRadio,TrackRadioBadge,trackRadioOn} from './SongRadio.jsx';
import {localVolumeLimit} from './volume-limit.js';
import {PhysicalPowerFeedback} from './PowerControls.jsx';
import {DevicePreparation} from './DevicePreparation.jsx';
import {QueueResume} from './QueueResume.jsx';
import {bindPlaybackEvent,volumeScope} from '../shared/control-target.js';
import {OutputVolumeSetup} from './OutputVolumeSetup.jsx';
import {TrackText} from './TrackText.jsx';
import {tr,translateFormat} from "../shared/i18n.js";
import {listeningReasons} from "../shared/listening.js";
import { panelProfile } from "../shared/display.js";
import { WallControls, SleepSurface } from "./WallExperience.jsx";
import {PlayAlong} from './PlayAlong.jsx';
import {StartupJoin} from './StartupJoin.jsx';
import {AudioVisualizer} from "./AudioVisualizer.jsx";
import {GlobalUpdateProgress,useDeviceUpdates} from "./DeviceUpdates.jsx";
import { LiveLibrary } from "./LiveLibrary.jsx";
import { Artwork } from "./Artwork.jsx";
import { bootPhaseLabels } from "./BootPanel.jsx";
import {HomeReadouts} from './SystemDashboard.jsx';
import { NetworkStatus } from "./NetworkStatus.jsx";
import { BuildBadge } from "./BuildBadge.jsx";
import { TouchVolume, useVolumeRequests } from "./TouchVolume.jsx";
import {createBrowseMemory} from './browse-memory.js';
import {controlVolumeLimit,muteFadeMs} from '../shared/volume.js';
import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import { saveSetupPreferences } from "./setup-api.js";
const restArmMs = 500;
const wakeHoldMs = 650;
import { flushSync } from "react-dom";
import { SkinPanel } from "./SkinPanel.jsx";
import { presets } from "../shared/themes.js";
import { themeVariables } from "../shared/themes.js";
import { tracks } from "../shared/playback.js";
import {SettingsPages} from './DeferredPanels.jsx';
import {useQueueDrag} from "./queue-drag.js";
import {preloadWhenIdle} from "./idle-preload.js";
import { Icon } from "./Icon.jsx";
import { StartupScreen } from "./StartupScreen.jsx";
import { PlaybackSeekControl } from "./SeekControl.jsx";
import { VideoArtwork } from './VideoArtwork.jsx';
import {KeyboardField} from './TouchKeyboard.jsx';
import {settingsSections} from '../shared/interface.js';
import {Rooms} from './Rooms.jsx';
import {BluetoothPairing} from './BluetoothReceiver.jsx';
import {NowPlayingBackdrop,NowPlayingWidgets,HeaderClock} from './NowPlayingExtras.jsx';
import {PartySheet} from './PartySheet.jsx';
import {LocalControl} from './LocalControl.jsx';
import {ShareSong} from './ShareSong.jsx';
import {LikeTrack} from './LikeTrack.jsx';
import {AlbumBack} from './AlbumBack.jsx';
import {Modal} from './Modal.jsx';

const SourcePicker=React.lazy(()=>import('./SourceSetup.jsx').then(m=>({default:m.SourcePicker})));
import {listeningSource,sourceNavigation,sourceCan} from '../shared/listening-sources.js';
const SourceJourney=React.lazy(()=>import('./SetupJourneys.jsx').then(m=>({default:m.SetupJourney})));
const duration = (n) =>
  Number.isFinite(n)
    ? `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`
    : "Live";
const sections = [
  ["playing", "Now Playing"],
  ["discover", "Ontdek"],
  ["library", "Mijn muziek"],
  ["search", "Zoeken"],
  ["queue", "Wachtrij"],
  ["rooms", "Ruimtes"],
];
const categories = [
  "Albums",
  "Artiesten",
  "Nummers",
  "Playlists",
  "Radio",
  "Favorieten",
];
function Cover({ index = 0, small = false }) {
  return (
    <div
      aria-hidden="true"
      className={`m2-cover m2-cover-${index % 3} ${small ? "m2-small" : ""}`}
    >
      <i />
      <span>{tr("TUNEBOX")}<br />{tr("SESSIONS ")}{tr(String(index + 1).padStart(2, "0"))}
      </span>
    </div>
  );
}
import {useFooterFlip} from './footer-flip.js';
import {markBarsMoving} from './bar-priority.js';
import {useLayoutFlip} from './layout-flip.js';
import {edgeDrag,startsOnControl,zoneSwipe,zoneEdge} from './edge-drag.js';
import {FooterInfo} from './FooterInfo.jsx';
import {postNotice,clearNotice} from './notice-bus.js';
import {VisualEffects} from './VisualEffects.jsx';
import {useBeatSource} from './beat-source.js';
import {PulseRing,BeatGlow,useCoverColours} from './BeatLooks.jsx';
import {startSkipHold,observeSkip,skipHoldMs,settleMs,changeHold,trackKey} from '../shared/skip-hold.js';
export function MusicShell({
  snapshot,
  offline,
  send,
  prefs,
  update,
  theme,
  themePreferences,
  setThemePreferences,
  setSnapshot,
  notice,
  startupPreview,
  onReplayStartup,
}) {
  const deviceUpdates=useDeviceUpdates();
  // 3.26.1: popups drawn outside the main screen (the global busy notice, the power-off surface) take the skin's
  // colours too; without this they fell back to the default gold (owner: the Wi-Fi search notice was yellow).
  useEffect(()=>{const root=document.documentElement,vars={...themeVariables(theme),'--panel':'var(--surface)'};for(const [k,v] of Object.entries(vars))if(typeof v==='string'||typeof v==='number')root.style.setProperty(k,String(v));},[theme]);
  const [startupReady,setStartupReady]=useState(false);
  const [security,setSecurity]=useState(null);
  useEffect(()=>{let live=true;const read=()=>fetch('/api/security/status').then(r=>r.ok?r.json():null).then(v=>{if(live)setSecurity(v);}).catch(()=>{});read();const timer=setInterval(read,15000);return()=>{live=false;clearInterval(timer);};},[]);
  const wall = panelProfile(location.search) === "wall-16-10";

  const [sleepPreview,setSleepPreview] = useState(false),[canSleep,setCanSleep]=useState(false);
  useEffect(()=>{
    if(snapshot.device.displayAwake!==false){
      setCanSleep(true);
      if(!offline)setSleepPreview(false);
    }
  },[snapshot.device.displayAwake,offline]);
  const sleeping = wall && (sleepPreview || (canSleep && !offline && snapshot.device.displayAwake === false));
  const [waking,setWaking]=useState(false);
  // 3.19: after rest, Now Playing plays a short entrance once (data-entering); CSS skips it when motion is off.
  const [entering,setEntering]=useState(false),wasSleeping=useRef(sleeping);
  // Page motion starts after the first navigation, so the screen does not move while TuneBox starts.
  const [navigated,setNavigated]=useState(false),firstPage=useRef(true);
  useEffect(()=>{if(wasSleeping.current&&!sleeping){setEntering(true);const t=setTimeout(()=>setEntering(false),1100);wasSleeping.current=sleeping;return()=>clearTimeout(t);}wasSleeping.current=sleeping;},[sleeping]);
  const wake = async () => {
    if(waking)return;
    setWaking(true);
    const begin=performance.now();
    const ok=offline?true:await send({type:'activity'});
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,180-(performance.now()-begin))));
    if(ok!==false)setSleepPreview(false);
    setWaking(false);
  };
  // A touch panel can report a stray touch or bounce right after the tap that started rest; ignore input briefly.
  const restStartedAt=useRef(-Infinity),[restReady,setRestReady]=useState(true);
  const restArmed=()=>performance.now()-restStartedAt.current>=restArmMs;
  // Waking from rest is a deliberate press-and-hold (a ring fills); a quick or stray touch only shows a hint.
  const wakeTimer=useRef(null),[wakeHold,setWakeHold]=useState('idle');
  const startWakeHold=()=>{clearTimeout(wakeTimer.current);setWakeHold('holding');wakeTimer.current=setTimeout(()=>{wakeTimer.current=null;setWakeHold('idle');wake();},wakeHoldMs);};
  const endWakeHold=()=>{if(wakeTimer.current===null)return;clearTimeout(wakeTimer.current);wakeTimer.current=null;setWakeHold(h=>h==='holding'?'hint':h);};
  useEffect(()=>{if(wakeHold!=='hint')return;const t=setTimeout(()=>setWakeHold('idle'),1800);return()=>clearTimeout(t);},[wakeHold]);
  useEffect(()=>()=>clearTimeout(wakeTimer.current),[]);
  const sleep = async () => {
    restStartedAt.current=performance.now();setRestReady(false);setTimeout(()=>setRestReady(true),restArmMs);
    window.dispatchEvent(new Event("tunebox-screen-rest"));
    setSleepPreview(true);
    if(!offline&&await send({type:'display-timeout'})===false)setSleepPreview(false);
  };

  const [liveViews, setLiveViews] = useState({});
  const browseMemory=useRef(null);if(!browseMemory.current)browseMemory.current=createBrowseMemory();
  const [party,setParty]=useState(false);
  const [settingsPage, setSettingsPage] = useState(0);
  const [page, setPage] = useState(wall?"playing":"discover"),
    [category, setCategory] = useState("Albums"),
    [detail, setDetail] = useState(null),
    [query, setQuery] = useState(""),
    [keyboard, setKeyboard] = useState(true),
    [offset, setOffset] = useState(0),
    [message, setMessage] = useState(""),
    [pending, setPending] = useState(false),
    [pendingAction,setPendingAction]=useState(null),
    [pendingItem,setPendingItem]=useState(null),
    [searchCycle,setSearchCycle]=useState(0);
  useEffect(()=>{if(firstPage.current){firstPage.current=false;return;}setNavigated(true);},[page,detail]);
  // 3.30.5 (owner: "sommige animatie haperig"): a new page's first frame is the heavy one (render, layout, raster). Its
  // entrance animations wait, paused on their first frame, until that frame is on screen, so the long frame no longer
  // swallows the start of the movement and makes it jump. Set straight on the element: no extra render.
  useLayoutEffect(()=>{const el=document.querySelector('main.music2');if(!el||firstPage.current)return;el.setAttribute('data-page-settling','');let b=0;const a=requestAnimationFrame(()=>{b=requestAnimationFrame(()=>el.removeAttribute('data-page-settling'));});return()=>{cancelAnimationFrame(a);cancelAnimationFrame(b);el.removeAttribute('data-page-settling');};},[page,detail]);
  const video=prefs.artwork==='video'&&!snapshot.spotify?.active&&snapshot.mode!=='standalone';
  // 3.16: on the wall's Now Playing page the header slides up after a few quiet seconds; a small tab brings it back.
  const headerOverride=(()=>{try{return localStorage.getItem('tunebox.headerAutoHide');}catch{return null;}})();
  const overlayHeader = wall && page === "playing" && prefs.headerAutoHide !== false && headerOverride !== "off";
  const autoHideHeader = overlayHeader && startupReady && !sleeping;
  const headerHideMs=(Number.isInteger(prefs.headerHideSeconds)?prefs.headerHideSeconds:90)*1000;
  const [headerHidden,setHeaderHidden]=useState(false),[bellAttention,setBellAttention]=useState(false);
  const headerTimer=useRef(null),fingers=useRef(0),touchedSinceBoot=useRef(false);
  // 3.28.9 (owner, 8 December 2026): "Als de tb boot houd header en footer in zicht." After a start both bars stay until
  // the first touch; from then on the idle times apply as usual.
  // While a finger is on the screen a bar never hides; the idle time starts again when it lifts.
  useEffect(()=>{const first=()=>{touchedSinceBoot.current=true;};addEventListener('pointerdown',first,{capture:true,once:true});return()=>removeEventListener('pointerdown',first,{capture:true});},[]);
  const hideHeaderLater=()=>{if(!touchedSinceBoot.current)return;headerTimer.current=setTimeout(()=>{if(fingers.current>0)return hideHeaderLater();setHeaderHidden(true);},headerHideMs);};
  // 3.29.5: the bars answer first. The shell attribute is set on the element right away so the CSS slide starts on the
  // compositor before React re-renders the shell. The state follows right after that frame is painted (not as a
  // transition: a transition can lag far behind on a busy panel, leaving the pull and edge catch in the old state).
  const afterPaint=fn=>{let done=false;const run=()=>{if(!done){done=true;fn();}};requestAnimationFrame(()=>setTimeout(run,0));setTimeout(run,120);};
  const slideBar=(bar,state)=>{const shell=document.querySelector('main.music2');if(shell&&shell.dataset[bar]&&shell.dataset[bar]!==state){markBarsMoving();shell.dataset[bar]=state;}};
  const showHeader=useCallback(()=>{clearTimeout(headerTimer.current);slideBar('header','shown');afterPaint(()=>setHeaderHidden(false));if(autoHideHeader)hideHeaderLater();},[autoHideHeader,headerHideMs]);
  const hideHeader=useCallback(()=>{clearTimeout(headerTimer.current);if(autoHideHeader)slideBar('header','hidden');afterPaint(()=>setHeaderHidden(true));},[autoHideHeader]);
  useEffect(()=>{showHeader();return()=>clearTimeout(headerTimer.current);},[showHeader]);
  // 3.28.6 (owner, 7 December 2026): the player bar on Now Playing can slide away too (default after 10 s); a tap where
  // it was brings it back. It never hides while the volume pop-up is open, and comes back for a message.
  const footerHideSeconds=Number.isInteger(prefs.footerAutoHide)?prefs.footerAutoHide:0;
  // 3.29.1 (owner, 13 December 2026): "Kunnen we de footer laten verdwijnen bij settings pagina om het scrollen te
  // vermijden? Met dezelfde functionaliteit om terug te krijgen zoals bij now playing." Settings opens with the player
  // bar hidden (its space goes to the page); the same pull brings it back and it slides away again after the same idle time.
  const autoHideFooter=wall&&(page==='playing'&&footerHideSeconds>0||page==='settings')&&startupReady&&!sleeping;
  const [footerHidden,setFooterHidden]=useState(false),footerTimer=useRef(null);
  // Restarting the idle time on a touch must not re-render the shell: a render in the middle of a volume drag
  // would disturb the slider, so only the timer is reset while the bar is already visible.
  const armFooter=useCallback(()=>{
   clearTimeout(footerTimer.current);if(!autoHideFooter||!touchedSinceBoot.current||footerHideSeconds<=0)return;
   const arm=()=>{footerTimer.current=setTimeout(()=>{if(fingers.current>0||document.querySelector('.touch-volume-popup[data-open]'))return arm();setFooterHidden(true);},footerHideSeconds*1000);};arm();
  },[autoHideFooter,footerHideSeconds]);
  const showFooter=useCallback(()=>{slideBar('footer','shown');afterPaint(()=>setFooterHidden(false));armFooter();
  },[armFooter]);
  const hideFooter=useCallback(()=>{clearTimeout(footerTimer.current);if(autoHideFooter)slideBar('footer','hidden');afterPaint(()=>setFooterHidden(true));},[autoHideFooter]);
  // 3.29.4 (owner: "de pijl op header en footer bewegen niet mee met in en uitklappen"): once the bar has slid, the shell
  // carries data-footer-moved, so every arrow that appears glides from the other arrow's place (the first one after a
  // start keeps its calm fade-in). It stays set: removing it would replay the fade-in on the arrow already in place. Set
  // on the element directly: a re-render here could disturb a volume drag that starts right after the bar returns.
  const footerWas=useRef(footerHidden);
  useLayoutEffect(()=>{
   if(footerWas.current===footerHidden)return;footerWas.current=footerHidden;const shell=document.querySelector('main.music2');if(shell)shell.dataset.footerMoved='';
  },[footerHidden]);
  const headerBar=useCallback(()=>document.querySelector('.music2 > .m2-header'),[]);
  // 3.29.9 (owner: "ook gaan de pijlen niet met dezelfde snelheid mee met de header en footer"): while a bar follows a
  // finger, its tab follows in the same frame. The header tab hangs from the header line and stops at the top edge;
  // the player-bar tabs stand on the player bar's line and stop at the bottom edge. Released, the stylesheet takes over.
  const followHeader=useCallback((offset,height)=>{const tab=document.querySelector('.music2 > .m2-header-pull');if(!tab)return;
   if(offset===null){tab.style.transition='';tab.style.translate='';return;}tab.style.transition='none';tab.style.translate=`0 ${Math.max(0,height-2+offset)}px`;},[]);
  const followFooter=useCallback((offset,height)=>{const hide=document.querySelector('.music2 > .m2-footer-hide'),pull=document.querySelector('.music2 > .m2-footer-pull>.m2-edge-pull');
   for(const tab of [hide,pull]){if(!tab)continue;if(offset===null){tab.style.transition='';tab.style.translate='';continue;}
    const y=Math.max(0,Math.min(height-3,offset));tab.style.transition='none';tab.style.translate=`0 ${tab===hide?y:y-(height-3)}px`;}},[]);
  // 3.28.8 (owner, 8 December 2026): "Footer en header in beeld houden als er input touch is." Any touch on Now Playing
  // brings both bars back and restarts both idle times; while a finger is down nothing hides, the time starts again on
  // release. Touches on the pulls (and drags that start there) are left to their own gesture.
  const armHeader=useCallback(()=>{clearTimeout(headerTimer.current);if(autoHideHeader)hideHeaderLater();},[autoHideHeader,headerHideMs]);
  const touchInput=useCallback(e=>{
   fingers.current=e.isPrimary===false?fingers.current+1:1;clearTimeout(headerTimer.current);clearTimeout(footerTimer.current);
   // 3.28.12 (owner, 9 December 2026): "als je in de footer bezig bent komt de header er vanzelf bij. dat moet alleen uit
   // bewuste acties komen", and the same for flipping the album. A touch keeps visible bars from hiding, but a hidden
   // bar only returns through its own pull, a tap at its edge or a message.
  },[]);
  // 3.29.9 (owner: "het swipen van header en footer is te precies, gebruik 1/3e van boven en beneden"): on Now Playing
  // the top third of the screen swipes the menu bar and the bottom third the player bar. The shell attribute is read
  // (not the React state) because it changes in the same frame as the slide.
  const swipeZone=e=>{
   if(page!=='playing'||e.pointerType==='mouse'&&e.button>0)return;
   const edge=zoneEdge(e),shell=e.currentTarget;
   if(edge==='top'&&autoHideHeader)zoneSwipe(e,{edge,shown:shell.dataset.header!=='hidden',bar:headerBar,onShow:showHeader,onHide:hideHeader,follow:followHeader});
   else if(edge==='bottom'&&autoHideFooter)zoneSwipe(e,{edge,shown:shell.dataset.footer!=='hidden',bar:footerRef.current,onShow:showFooter,onHide:hideFooter,follow:followFooter});
  };
  const touchEnd=useCallback(()=>{fingers.current=Math.max(0,fingers.current-1);if(fingers.current)return;armHeader();armFooter();},[armHeader,armFooter]);
  // The lift is heard on the window: a finger that leaves the shell (a dialog, the screen edge) still counts as lifted.
  useEffect(()=>{const up=()=>{if(fingers.current>0)touchEnd();},reset=()=>{if(fingers.current>0){fingers.current=1;touchEnd();}};
   addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);addEventListener('blur',reset);
   return()=>{removeEventListener('pointerup',up,true);removeEventListener('pointercancel',up,true);removeEventListener('blur',reset);};},[touchEnd]);
  useEffect(()=>{showFooter();return()=>clearTimeout(footerTimer.current);},[showFooter]);
  // Settings opens without the bar; any other page (Now Playing included) opens with it, as before.
  const lastFooterPage=useRef(page);
  useEffect(()=>{if(autoHideFooter&&page==='settings')hideFooter();else if(lastFooterPage.current==='settings')showFooter();lastFooterPage.current=page;},[autoHideFooter,page,hideFooter,showFooter]);
  // 3.28.13 (owner): messages go to the notification tray (the bell drops in over a collapsed menu) instead of pulling
  // the player bar back. Losing the connection still shows the bar, because its status line explains it.
  useEffect(()=>{if(offline)showFooter();},[offline]);
  useEffect(()=>{
   if(!wall)return;
   const text=message||(typeof notice==='string'?notice:'');
   if(!text){clearNotice('message');return;}
   postNotice({id:'message',icon:'alert',title:'Message',detail:text,attention:true,actions:[{label:'Dismiss',run:()=>setMessage('')}]});
  },[wall,message,notice]);
  const prompted=useRef(false);
  useEffect(()=>{const manager=deviceUpdates?.info?.manager;if(!prompted.current&&manager?.managed&&!manager.simulated&&manager.setupComplete===false){prompted.current=true;setSettingsPage(13);setPage("settings");}},[deviceUpdates?.info?.manager?.managed,deviceUpdates?.info?.manager?.setupComplete]);
  const [favorites, setFavorites] = useState(() => {
    try {
      const v = JSON.parse(
        localStorage.getItem("tunebox-example-favorites") || "[]",
      );
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(
        "tunebox-example-favorites",
        JSON.stringify(favorites),
      );
    } catch {
      setMessage("Favorieten kunnen niet worden opgeslagen.");
    }
  }, [favorites]);
  const bluetooth=snapshot.bluetooth,bluetoothActive=bluetooth?.active===true,phone=bluetooth?.devices?.find(d=>d.connected),spotifyActive=snapshot.spotify?.active===true,source=listeningSource(snapshot),nav=sourceNavigation(snapshot).filter(id=>id!=='discover'||source!=='music-assistant');// 3.30.1: Discover showed the same live library as My music; hidden for now.
  const [sourceOpen,setSourceOpen]=useState(false),[sourceJourney,setSourceJourney]=useState(null);
  const lock = useRef(false),
    device = snapshot.device,
    playback = bluetoothActive?{connected:bluetooth.available,playing:phone?.status==='playing',position:0,observedAt:0,index:0,queue:[{id:'bluetooth',title:phone?.title||'Bluetooth audio',artist:phone?.artist||phone?.name||'Connect your phone',album:'',duration:null}],volume:bluetooth.volume,muted:bluetooth.volume===0,playerName:'Bluetooth',capabilities:['volume_set']}:snapshot.playback,
    current = playback.queue[playback.index],
    simulated = !spotifyActive&&!bluetoothActive&&snapshot.mode === "simulation",
    available = !offline && playback.connected,
    control =
      available && (spotifyActive || bluetoothActive || simulated || snapshot.musicAssistant?.controlEnabled),
    volume = snapshot.outputVolume?.supported?snapshot.outputVolume.value:simulated ? (snapshot.audio?.volume ?? 32) : playback.volume,
    muted = snapshot.outputVolume?.supported?snapshot.outputVolume.muted:simulated ? snapshot.audio?.muted : playback.muted;
  const [skipHold,setSkipHold]=useState(null),[,setSkipTick]=useState(0);
  const skipView=observeSkip(skipHold,current,Date.now()),shown=skipView.display||current,skipLoading=skipView.loading;
  useEffect(()=>{if(skipView.hold!==skipHold)setSkipHold(skipView.hold);},[skipView.hold,skipHold]);
  // 3.28.4: every track change (also from the remote, a button or Music Assistant) gets the same guard against a stale report of the previous track.
  const lastLive=useRef(current),liveKey=trackKey(current);
  // 3.28.4: footer buttons glide to their new place between the full and the compact layout.
  const footerRef=useRef(null),footerLayout=wall&&page!=='playing'?'compact':'full';
  useFooterFlip(footerRef,footerLayout,prefs.animations!=='off'&&prefs.presentationProfile!=='pi3');
  useEffect(()=>{const before=lastLive.current;lastLive.current=current;if(!skipHold){const hold=changeHold(before,current,Date.now());if(hold)setSkipHold(hold);}},[liveKey]);
  // 3.22: the number of songs waiting, as a badge on Queue (Music Assistant's full count, else the visible window).
  const queueCount=bluetoothActive?0:Number.isInteger(playback?.upcoming)?playback.upcoming:Math.max(0,(playback?.queue?.length||0)-1-(playback?.index||0));
  // 3.23: songs that keep playing or track radio add to the queue arrive with an animation and a short note.
  const queueSeen=useRef(null),[queueAdded,setQueueAdded]=useState({ids:new Set(),count:0,by:null,at:0});
  const queueIds=(playback?.queue||[]).map(t=>t.id).filter(id=>id&&id!=='none');
  const queueKey=queueIds.join('|');
  useEffect(()=>{
   const seen=queueSeen.current;queueSeen.current={ids:new Set(queueIds),queueId:playback?.queueId||null};
   if(!seen||seen.queueId!==(playback?.queueId||null))return;
   const fresh=queueIds.filter(id=>!seen.ids.has(id));
   // Only additions after the songs already known (a replaced queue has nothing in common and is not an addition).
   if(!fresh.length||!queueIds.some(id=>seen.ids.has(id)))return;
   const by=trackRadioOn(playback)?'radio':playback?.keepPlaying===true?'keep':null;
   setQueueAdded({ids:new Set(fresh),count:fresh.length,by,at:Date.now()});
  },[queueKey]);
  useEffect(()=>{if(!queueAdded.count)return;const t=setTimeout(()=>setQueueAdded({ids:new Set(),count:0,by:null,at:0}),4000);return()=>clearTimeout(t);},[queueAdded.at]);
  // 3.20: tapping the cover on Now Playing turns it over. It turns back for a new song, and by itself after a minute.
  // 3.20: the video switch is an icon like the visualizer and share buttons; its state stays in the label.
  // 3.21.0 hotfix: with PCM measurement suspended there is nothing to visualise, so the visualizer stays off.
  const effectsOn=wall&&prefs.nowPlayingEffects===true&&source!=='none';
  const visualizerOn=!["off","organ"].includes(prefs.visualizer)&&!effectsOn&&!snapshot.audioSuspended&&!spotifyActive&&source!=='none';
  // 3.29.6: beat looks on the locked tempo (pulse ring, count lights, breathing light); never with the Retro
  // ride (it has its own beat) or a video, and only while Now Playing is on screen and awake.
  // 3.29.7: the light organ was removed at the owner's request ("is heel lelijk"); a stored 'organ' choice reads as off.
  // A spectrum or meter visualizer already shows the music and holds the one live audio feed, so the looks wait for it.
  const beatLooksOn=page==='playing'&&!bluetoothActive&&!effectsOn&&!snapshot.audioSuspended&&!spotifyActive&&source!=='none'&&prefs.artwork!=='video'&&device.displayAwake!==false&&!sleeping&&!visualizerOn&&(prefs.beatPulse||prefs.beatGlow);
  const beat=useBeatSource({active:beatLooksOn&&startupReady&&!offline,playing:playback.playing===true&&playback.muted!==true,timing:prefs.timing,timeline:playback,lowPower:prefs.lowPower});
  // 3.29.4: Now Playing elements glide to their new place when the visualizer, Retro ride or look changes.
  const playingRef=useRef(null);
  useCoverColours(playingRef,beatLooksOn&&!simulated?shown.artwork:null);
  useLayoutFlip(playingRef,`${visualizerOn?prefs.visualizer:'off'}|${effectsOn}|${prefs.nowPlayingLook}`,page==='playing'&&prefs.animations!=='off'&&prefs.presentationProfile!=='pi3');
  // 3.28.7: Visual effects. Stopped during an update install, in screen rest and while asleep (installs must stay calm).
  const installBusy=['preparing','downloading','verifying','installing','restarting','checking-health','rolling-back'].includes(deviceUpdates?.info?.status);
  // 3.30.5: fetch what the next tap probably needs while the panel is idle (never during an install or rest).
  const nextArt=playback.queue.slice(playback.index+1,playback.index+25).map(t=>t.artwork).join('\n');
  useEffect(()=>{if(!wall)return;preloadWhenIdle({busy:installBusy||sleeping||prefs.lowPower===true||prefs.presentationProfile==='pi3',artwork:nextArt?nextArt.split('\n'):[]});},[wall,installBusy,sleeping,prefs.lowPower,prefs.presentationProfile,nextArt]);
  const videoLabel=prefs.lowPower ? prefs.presentationProfile==='smooth'?"Video off · Smooth graphics":"Video uit · Pi 3 modus" : "Video Artwork";
  const [coverFlipped,setCoverFlipped]=useState(false),aboutKey=shown.mediaKey||shown.id;
  useEffect(()=>{setCoverFlipped(false);},[aboutKey]);
  useEffect(()=>{if(!coverFlipped)return;const t=setTimeout(()=>setCoverFlipped(false),60000);return()=>clearTimeout(t);},[coverFlipped]);
  useEffect(()=>{if(!skipHold)return;const t=setTimeout(()=>setSkipTick(v=>v+1),skipHold.phase==='holding'?skipHoldMs+50:settleMs+100);return()=>clearTimeout(t);},[skipHold]);
  const volumeRequests = useVolumeRequests(event=>send(snapshot.outputVolume?.supported?bindPlaybackEvent(event,snapshot):bluetoothActive?{...event,sourceId:bluetooth.sessionId}:bindPlaybackEvent(event,snapshot)),volumeScope(snapshot));
  const [mutePending,setMutePending]=useState(false),[muteTarget,setMuteTarget]=useState(null);
  const localMute=async()=>{if(mutePending)return;setMutePending(true);const soft=snapshot.outputVolume?.softMuteSupported||simulated;if(soft&&!muted)setMuteTarget(Math.min(volume,prefs.muteVolume??2,localVolumeLimit(snapshot)));try{await Promise.all([send(bindPlaybackEvent({type:'mute',value:!muted},snapshot)),new Promise(r=>setTimeout(r,soft&&!muted?muteFadeMs:0))]);}finally{setMutePending(false);setMuteTarget(null);}};
  const requestVolume=value=>{setMuteTarget(null);volumeRequests.request(value);};
  const canVolume =
    (snapshot.outputVolume?.supported?!offline:control) &&
    Number.isFinite(volume) &&
    (snapshot.outputVolume?.supported||simulated || playback.capabilities?.includes("volume_set"));
  const hasMute=!!snapshot.outputVolume?.supported||!bluetoothActive&&(simulated||["volume_mute","volume_mute_soft"].some(c=>playback.capabilities?.includes(c)));
  const canMute=!mutePending&&(snapshot.outputVolume?.supported?!offline:control&&!pending&&hasMute);
  const toggleMute=()=>{if(canMute)return snapshot.outputVolume?.supported||simulated?localMute():command({type:'mute',value:!muted});};
  const animation = useRef(null);
  const returnTo = useRef({ page: "library", detail: null });
  const [direction, setDirection] = useState("crossfade");
  function navigate(change, motion = "crossfade") {
    animation.current?.skipTransition();
    const commit = () => {
      setDirection(motion);
      change();
    };
    if (
      !wall && !prefs.lowPower &&
      document.startViewTransition &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      // Direction belongs to the transition snapshots; keep it off global CSS state.
      document.documentElement.dataset.tuneboxMotion = motion;
      animation.current = document.startViewTransition(() => flushSync(commit));
      animation.current.finished.catch(() => {});
    } else commit();
  }
  const go = (id) => {
    if(id!=='settings'&&!nav.includes(id))return;
    if(page==='settings'&&id!=='settings'&&window.tuneboxBeforeSettingsLeave){window.tuneboxBeforeSettingsLeave(()=>{navigate(()=>{setPage(id);setDetail(null);setMessage('');});});return;} 
    if (id === "playing" && page !== "playing")
      returnTo.current = { page, detail };
    navigate(() => {
      setPage(id);
      setDetail(null);
      setMessage("");
    });
  };
  useEffect(()=>{if(page!=='settings'&&!nav.includes(page)){setPage(page==='discover'&&nav.includes('library')?'library':'playing');setDetail(null);}setSkipHold(null);},[source]);
  useEffect(()=>{const show=e=>{if(typeof e.detail==='string')setMessage(e.detail.slice(0,200));};window.addEventListener('tunebox-notice',show);return()=>window.removeEventListener('tunebox-notice',show);},[]);
  const lastButtonWake=useRef(null);
  useEffect(()=>{
    const id=snapshot.navigation?.buttonWakeId;
    if(!id||id===lastButtonWake.current)return;
    lastButtonWake.current=id;
    setSleepPreview(false);
    go('playing');
  },[snapshot.navigation?.buttonWakeId]);
  const back = () => {
    navigate(() => {
      if (page === "playing") {
        setPage(returnTo.current.page);
        setDetail(returnTo.current.detail);
      } else setDetail(null);
    }, "back");
  };
  async function command(event) {
    if (lock.current) return false;
    let ok=true;
    lock.current = true;
    // Skipping: keep showing this track with a loading state until the new one arrives (no flash back).
    if(['next','previous'].includes(event.type))setSkipHold(startSkipHold(current,Date.now()));
    setPending(true);setPendingAction(event.type);setPendingItem(event.id??null);
    setMessage("");
    try {
      // 3.26: with Bluetooth as the source, play/pause/next/previous go to the connected device (AVRCP).
      if(bluetoothActive)await deviceUpdates.action('bluetooth-media',{action:event.type}).catch(e=>setMessage(e.message));
      else ok=await send(event)!==false;
    } finally {
      lock.current = false;
      setPending(false);setPendingAction(null);setPendingItem(null);
    }
    return ok;
  }
  // 3.30.5 (owner: "Ongedaan maken" after removing or moving a waiting song). A removal waits five seconds before it is
  // sent, with the row already gone, so Undo needs nothing from Music Assistant; a move is undone by the reverse move.
  const commandRef=useRef(command);commandRef.current=command;
  const [queueUndo,setQueueUndo]=useState(null),undoState=useRef(null),undoTimer=useRef(null);
  const flushUndo=useCallback(()=>{const u=undoState.current;clearTimeout(undoTimer.current);undoState.current=null;setQueueUndo(null);return u?.kind==='remove'?commandRef.current({type:'queue-remove',id:u.id}):Promise.resolve(true);},[]);
  const offerUndo=useCallback(u=>{undoState.current=u;setQueueUndo(u);clearTimeout(undoTimer.current);undoTimer.current=setTimeout(flushUndo,5000);},[flushUndo]);
  const removeLater=useCallback(async t=>{await flushUndo();offerUndo({kind:'remove',id:t.id,title:t.title});},[flushUndo,offerUndo]);
  const undoQueue=()=>{const u=undoState.current;clearTimeout(undoTimer.current);undoState.current=null;setQueueUndo(null);if(u?.kind==='move')commandRef.current({type:'queue-move',id:u.id,shift:-u.shift});};
  // Leaving the queue page sends a waiting removal at once.
  useEffect(()=>{if(page!=='queue'&&undoState.current)flushUndo();},[page,flushUndo]);
  useEffect(()=>()=>{if(undoState.current?.kind==='remove')commandRef.current({type:'queue-remove',id:undoState.current.id});clearTimeout(undoTimer.current);},[]);
  // 3.28.5 (owner, 7 December 2026): Keep playing left the footer; it is set in Settings → Playback, and the queue says when it added songs.
  const visualizerWorking=useRef(false),[visualizerPending,setVisualizerPending]=useState(false);
  async function toggleVisualizer(){
    if(visualizerWorking.current)return;visualizerWorking.current=true;setVisualizerPending(true);
    try{
    // 3.29.2 (owner): off → spectrum → meters → off. The spectrum shows as light bars when Graphics is Smooth.
    const next=['off','organ'].includes(prefs.visualizer)?'spectrum':['light','spectrum'].includes(prefs.visualizer)?'meters':'off';
    update('artwork','cover');
    if(next!=='off'&&!offline){
      try{
        const r=await fetch('/api/audio?watch=1',{signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error();const audio=await r.json();
        if(!audio.configured){setSettingsPage(14);go('settings');return;}
        if(!audio.enabled){const enabled=await fetch('/api/audio/settings',{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':deviceUpdates?.info?.controlToken||''},body:JSON.stringify({enabled:true}),signal:AbortSignal.timeout(5000)});if(!enabled.ok)throw Error();}
      }catch{setMessage('Audio analysis is unavailable. Open Audio settings.');return;}
    }
    update('visualizer',next);
    // Keep the choice on TuneBox too; otherwise the next preferences update from the server restores the old mode.
    if(wall&&!offline&&deviceUpdates?.info?.controlToken)await saveSetupPreferences(deviceUpdates.info.controlToken,{prefs:{visualizer:next,artwork:'cover'}}).catch(()=>{setMessage('Visualizer preference could not be saved.');});
    }finally{visualizerWorking.current=false;setVisualizerPending(false);}
  }
  const sample = tracks.filter((t) =>
    `${t.title} ${t.artist} ${t.album}`
      .toLocaleLowerCase()
      .includes(query.toLocaleLowerCase()),
  );
  const choose = (t) => {
    navigate(() => {
      setDetail(t);
      setOffset(0);
    }, "forward");
  };
  const act = (t, next = false) => {
    const id = playback.queue.find((q) => q.title === t.title)?.id;
    if (!id) {
      setMessage("Dit voorbeeld is niet meer beschikbaar in de wachtrij.");
      return;
    }
    command({ type: "queue-add", id, next });
  };
  const title = detail
    ? detail.album
    : page === "playing"
      ? "Nu spelen"
      : page === "settings"
        ? "Instellingen"
        : sections.find((s) => s[0] === page)?.[1];
  // 3.30.5: hold the grip (three lines) and drag to reorder the queue.
  // 3.30.5: time left in the queue: the rest of this song plus every waiting song (songs being removed do not count).
  const queueLeft=page==='queue'?Math.max(0,(current?.duration||0)-(playback.position||0))+playback.queue.slice(playback.index+1).reduce((sum,t)=>sum+(queueUndo?.kind==='remove'&&queueUndo.id===t.id?0:Number(t.duration)||0),0):0;
  const queueList=useRef(null),queueShown=wall?playback.queue:playback.queue.slice(offset,offset+3);
  // 3.30.6: songs Music Assistant already sends to the speaker keep their place (the server refuses to move them), so
  // they get no grip and nothing can be dropped above them.
  const queueFixed=playback.index+(Number.isInteger(playback.locked)?playback.locked:0);
  const queueDrag=useQueueDrag({items:queueShown,listRef:queueList,firstMovable:Math.max(0,queueFixed+1-(wall?0:offset)),disabled:!control||pending||spotifyActive||queueUndo?.kind==='remove',onMove:async(id,shift)=>{await flushUndo();const ok=await command({type:'queue-move',id,shift});if(ok&&wall){const t=playback.queue.find(x=>x.id===id);offerUndo({kind:'move',id,shift,title:t?.title||''});}return ok;}});
  const cards = (list = tracks) => (
    <div className="m2-cards">
      {list.map((t, i) => (
        <button key={t.id} className="m2-card" onClick={() => choose(t)}>
          <Cover index={i} />
          <strong>{category === "Artiesten" ? t.artist : t.album}</strong>
          <small>{t.artist}</small>
        </button>
      ))}
    </div>
  );
  return (
    <main
      className={"music2"+(page==="settings"&&(wall||settingsPage>=12)?" immersive-settings":"")+(page==="settings"&&wall?" compact-header":"")+(wall&&!detail&&['discover','library','search'].includes(page)?' clean-browse':'')}
      data-panel={wall ? "wall-16-10" : "legacy-wide"}
      onContextMenu={e=>{if(!e.target.closest('input,textarea,[contenteditable="true"]'))e.preventDefault();}}
      onDragStart={e=>{if(e.target.tagName==='IMG')e.preventDefault();}}
      onPointerDownCapture={sleeping ? e=>{e.preventDefault();e.stopPropagation();if(restArmed())startWakeHold();}:autoHideHeader||autoHideFooter?e=>{touchInput(e);swipeZone(e);}:undefined}
      onPointerUpCapture={sleeping ? e=>{e.preventDefault();e.stopPropagation();endWakeHold();}:undefined}
      onPointerCancelCapture={sleeping ? ()=>endWakeHold():undefined}
      onClickCapture={sleeping ? e=>{e.preventDefault();e.stopPropagation();}:undefined}
      onKeyDownCapture={sleeping ? e=>{e.preventDefault();e.stopPropagation();if(restArmed())wake();}:undefined}
      data-theme={theme.id}
      data-page={page}
      data-retro-effects={page==='playing'&&effectsOn&&!video&&!bluetoothActive||undefined}
      data-header={autoHideHeader&&headerHidden?"hidden":"shown"}
      data-footer={autoHideFooter&&footerHidden?"hidden":"shown"}
      data-volume-glass={prefs.volumePopupGlass!==false||undefined}
      data-header-mode={autoHideHeader?"auto":"fixed"}
      data-header-layout={overlayHeader?"overlay":"flow"}
      data-performance={prefs.presentationProfile||(prefs.lowPower?"pi3":"standard")}
      data-animations={prefs.animations==="off"||prefs.presentationProfile==="pi3"?"off":"on"}
      data-entering={entering||undefined}
      data-navigated={navigated||undefined}
      data-skin={
        presets.some((p) => p.id === theme.id) ? theme.id : "reference-dark"
      }
      data-diagnostics={theme.diagnostics}
      style={{
        ...themeVariables(theme),
        "--brightness": wall ? 1 : prefs.brightness / 100,
        // 3.20: the current cover, for backgrounds that lie over the screen (the touch keyboard).
        ...(typeof shown.artwork==='string'&&/^\/api\/artwork\/[a-f0-9]{64}$/.test(shown.artwork)?{"--now-art":`url("${shown.artwork}")`}:{}),
      }}
      data-motion={direction}
    >
      <GlobalUpdateProgress />
      <DevicePreparation state={snapshot.preparation}/>
      <PhysicalPowerFeedback shutdown={snapshot.navigation?.buttonShutdown}/>
      {page==='playing'&&!sleeping&&<QueueResume snapshot={snapshot} offline={offline} onSnapshot={setSnapshot}/>}
      {wall&&(page==='settings'||page==='playing'&&!bluetoothActive&&!video&&!effectsOn)&&<NowPlayingBackdrop snapshot={snapshot} prefs={prefs} offline={offline} ready={startupReady}/>}
      {(sleeping||waking) && <SleepSurface prefs={prefs} snapshot={snapshot} offline={offline} wake={wake} waking={waking} armed={restReady} hold={wakeHold} holdMs={wakeHoldMs} />}

      <StartupScreen
        mode={device.mode}
        offline={offline}
        preview={startupPreview}
        staticOnly={prefs.lowPower}
        animationMode={prefs.startupAnimation}
        boot={snapshot.boot}
        onComplete={setStartupReady}
      />
      <StartupJoin offer={snapshot.rejoinOffer||null} active={wall&&startupReady&&!sourceOpen&&!sourceJourney&&!offline&&!sleeping&&!spotifyActive&&!bluetoothActive&&(!snapshot.onboardingRequired||snapshot.preferences?.setupDeferred)&&snapshot.mode==='music-assistant'&&!['settings','rooms'].includes(page)&&!['installing','restarting','checking-health','rolling-back'].includes(deviceUpdates.info?.status)} controlToken={deviceUpdates.info?.controlToken} onSnapshot={setSnapshot} onRooms={()=>go('rooms')} onUnlock={()=>{setSettingsPage(21);go('settings');}}/>
      {autoHideHeader&&headerHidden&&<div className="m2-header-catch" aria-hidden="true" onPointerDown={e=>{e.preventDefault();edgeDrag(e,{edge:'top',shown:false,bar:headerBar,onTap:showHeader,onShow:showHeader,follow:followHeader});}}/>}
      {/* 3.28.12 (owner): with the menu collapsed the faded TuneBox mark stays at the top left, and a notification that
          needs attention drops in once from the top as a bell; a tap opens the notifications. */}
      {autoHideHeader&&headerHidden&&<span className="m2-brand-ghost" aria-hidden="true">{tr("DAW ")}<b>{tr("TuneBox")}</b></span>}
      {autoHideHeader&&headerHidden&&bellAttention&&<button className="m2-attention-drop" aria-label={tr("Meldingen")} onClick={()=>dispatchEvent(new Event('tunebox:open-notifications'))}><Icon name="bell" size={26}/><i aria-hidden="true"/></button>}
      {autoHideHeader&&<button className="m2-header-pull m2-edge-pull" data-direction={headerHidden?"down":"up"} aria-label={tr(headerHidden?"Show menu":"Hide menu")} aria-expanded={!headerHidden} onPointerDown={e=>{/* 3.29.9: the shell attribute flips in the slide's own frame; the React state follows a frame later. */const open=e.currentTarget.closest('main')?.dataset.header!=='hidden';edgeDrag(e,{edge:'top',shown:open,bar:headerBar,onTap:open?hideHeader:showHeader,onShow:showHeader,onHide:hideHeader,follow:followHeader});}} onClick={e=>{if(e.detail===0)(headerHidden?showHeader:hideHeader)();}}><Icon name="chevron" size={30} className="m2-header-pull-icon"/></button>}
      <header className="m2-header" onPointerDown={autoHideHeader&&!headerHidden?e=>{if(!startsOnControl(e))edgeDrag(e,{edge:'top',shown:true,bar:headerBar,onHide:hideHeader,follow:followHeader});}:undefined}>
        <button className="m2-brand" data-system={!startupReady?"loading":offline||source==="music-assistant"&&snapshot.musicAssistant?.connected!==true?"partial":"ready"} inert={autoHideHeader&&headerHidden} onClick={() => go("playing")} aria-label={tr("Now Playing")}>{tr("DAW ")}<b>{tr("TuneBox")}</b>
        </button>
        <nav aria-label={tr("Muzieknavigatie")} inert={autoHideHeader&&headerHidden}>
          {sections.filter(([id])=>nav.includes(id)).map(([id, label]) => (
            <button
              key={id}
              aria-label={tr(label)}
              aria-current={page === id ? "page" : undefined}
              onClick={() => go(id)}
            >
              <Icon name={id} />
              {tr(label)}
              {id==='queue'&&queueCount>0&&<span className="m2-nav-badge" key={queueAdded.at||0} data-bump={queueAdded.count>0||undefined} aria-label={tr('Tracks in queue')} title={translateFormat('{count} songs waiting',{count:queueCount})}>{queueCount>99?'99+':queueCount}</span>}
            </button>
          ))}
          {!['music-assistant','simulation'].includes(source)&&<button aria-label={tr('Music sources')} onClick={()=>setSourceOpen(true)}><Icon name="speaker"/>{tr('Sources')}</button>}
        </nav>
        {prefs.headerClock!==false&&<HeaderClock label={tr('Clock')} timeZone={snapshot.preferences?.clock?.timeZone} hour12={snapshot.preferences?.clock?.hour12===true}/>}
        <NetworkStatus snapshot={snapshot} offline={offline} />
        {wall && <WallControls snapshot={snapshot} offline={offline} prefs={prefs} updates={deviceUpdates} security={security} onAttention={setBellAttention}
          onSleep={sleep}
          onNavigate={id=>{const target=id==='status'?'system':id==='screen'?'display':id;const section=settingsSections.find(s=>s[0]===target);if(section){setSettingsPage(section[3]);go('settings');}else go(id);}} />}

        <button
          aria-label={tr("Instellingen")} aria-current={page==='settings'?'page':undefined}
          onClick={() => {
            setSettingsPage(0);
            go("settings");
          }}
        >
          <Icon name="settings" />{(deviceUpdates?.info?.available||security?.enabled&&!security.unlocked)&&<i className="attention-dot"/>}
        </button>
      </header>
      {(detail||!wall||!['discover','library','search'].includes(page))&&<div className="m2-heading" data-detail={detail?"true":undefined}>
        <div>
          {detail && (
            <button
              className="m2-back"
              aria-label={
                tr(page === "playing"
                  ? "Terug naar muziek"
                  : "Terug naar overzicht")
              }
              onClick={back}
            >
              <Icon name="back" />
            </button>
          )}
          {(detail||!['discover','library','search'].includes(page))&&<h1>{tr(title)}</h1>}
        </div>
        <div className="m2-version-status" hidden={wall}>
          <div className="m2-build-boot">
            <button
              className="boot-shortcut"
              aria-label={tr("Open opstartcontrole")}
              onClick={() => {
                setSettingsPage(11);
                go("settings");
              }}
            >
              {tr(offline
                ? "Offline"
                : bootPhaseLabels[snapshot.boot?.phase] || "Opstartstatus")}
            </button>
            <BuildBadge snapshot={snapshot} offline={offline} />
          </div>
          <small className={offline ? "m2-warning" : ""}>
            {tr(offline
              ? "Offline · instellingen beschikbaar"
              : simulated
                ? "● SIMULATIE · VOORBEELDBIBLIOTHEEK"
                : "● MUSIC ASSISTANT · LIVE BIBLIOTHEEK")}
          </small>
        </div>
      </div>}
      <section
        className="m2-content"
        aria-label={tr(title)}
        key={`${page}-${detail?.id || "list"}`}
      >
        {!simulated && ["discover", "library", "search"].includes(page) ? (
          <LiveLibrary
            view={page}
            snapshot={snapshot}
            offline={offline}
            onSnapshot={setSnapshot}
            onPlaying={() => go("playing")}
            onConfigure={()=>{setSettingsPage(13);go('settings');}}
            state={liveViews[page] || {}}
            scrollMemory={browseMemory.current}
            onState={(state) => setLiveViews((v) => ({ ...v, [page]: state }))}
          />
        ) : detail ? (
          <div className="m2-detail">
            <Cover index={tracks.findIndex((t) => t.id === detail.id)} />
            <div>
              <small>{tr("VOORBEELDALBUM · ")}{detail.artist}</small>
              <h2>{detail.album}</h2>
              <p>
                {detail.title} · {tr(duration(detail.duration))}
              </p>
              <div className="m2-actions">
                <button
                  aria-pressed={favorites.includes(detail.id)}
                  onClick={() =>
                    setFavorites((f) =>
                      f.includes(detail.id)
                        ? f.filter((id) => id !== detail.id)
                        : [...f, detail.id],
                    )
                  }
                >
                  <Icon name="heart" size={16} />{tr(" ")}
                  {tr(favorites.includes(detail.id)
                    ? "Favoriet opgeslagen"
                    : "Bewaar favoriet")}
                </button>
                <button
                  className="m2-primary"
                  disabled={!control || !simulated || pending}
                  onClick={() => {
                    command({
                      type: "queue-select",
                      id: playback.queue.find((t) => t.title === detail.title)
                        ?.id,
                    });
                    go("playing");
                  }}
                >
                  <Icon name="play" size={16} />{tr(" Speel nu")}</button>
                <button
                  disabled={!control || !simulated || pending}
                  onClick={() => act(detail, true)}
                >{tr("Als volgende")}</button>
                <button
                  disabled={!control || !simulated || pending}
                  onClick={() => act(detail)}
                >{tr("Voeg toe aan einde")}</button>
              </div>
              <p className="m2-subtle">{tr("Voorbeeldselectie · echte albums en aanbevelingen volgen via de NUC.")}</p>
            </div>
          </div>
        ) : page === "discover" ? (
          <div className={"discover-wrap "+(snapshot.preferences?.dashboard?.visible?.length?"has-readouts":"")}><HomeReadouts snapshot={snapshot} offline={offline}/><div className="m2-discover">
            <button
              className="m2-feature"
              onClick={() => {
                setCategory("Playlists");
                go("library");
              }}
            >
              <small>{tr("VOOR JOU / VOORBEELD")}</small>
              <h2>{tr("Laat de avond")}<br />{tr("maar beginnen.")}</h2>
              <span>{tr("Rustige ontdekkingen, grote klanken.")}</span>
              <div className="m2-feature-orb" />
            </button>
            <div className="m2-discover-right">
              <div className="m2-section-label">{tr("Verder luisteren ")}<span>{tr("Spotify & Tidal · concept")}</span>
              </div>
              {tr(cards())}
              <div className="m2-note">{tr("Persoonlijke aanbevelingen sluiten we later aan op Music Assistant op de NUC.")}</div>
            </div>
          </div>
        </div>) : page === "library" ? (
          <div className="m2-library">
            <div className="m2-filters">
              {categories.map((c) => (
                <button
                  key={c}
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                >
                  {tr(c)}
                </button>
              ))}
            </div>
            {category === "Radio" ? (
              <div className="m2-empty">
                <Icon name="radio" size={30} />
                <h2>{tr("Een wereld aan stations.")}</h2>
                <p>{tr("Je favoriete stations verschijnen hier zodra de radiobron is gekoppeld.")}</p>
                <small>{tr("Geen radiostream verbonden · voorbeeldscherm")}</small>
              </div>
            ) : category === "Nummers" ? (
              <div className="m2-list">
                {tracks.map((t, i) => (
                  <button key={t.id} onClick={() => choose(t)}>
                    <span>0{tr(i + 1)}</span>
                    <strong>{t.title}</strong>
                    <span>{t.artist}</span>
                    <small>{tr(duration(t.duration))} ›</small>
                  </button>
                ))}
              </div>
            ) : category === "Favorieten" ? (
              favorites.length ? (
                cards(tracks.filter((t) => favorites.includes(t.id)))
              ) : (
                <div className="m2-empty">
                  <h2>{tr("Jouw muziek, dichtbij.")}</h2>
                  <p>{tr("Open een voorbeeldalbum en kies Bewaar favoriet.")}</p>
                </div>
              )
            ) : (
              cards()
            )}
          </div>
        ) : page === "search" ? (
          <div className="m2-search">
            <div className="m2-search-results">
              {wall?<div className="live-search-field"><KeyboardField key={searchCycle} label="Search music" value={query} onChange={setQuery} commitDelay={260} autoOpen maxLength={120}/><button onClick={()=>{setQuery('');setSearchCycle(v=>v+1);}}>{tr('New search')}</button></div>:<label className="m2-searchbox">
                <Icon name="search" />
                <input
                  aria-label={tr("Zoek muziek")}
                  value={query}
                  placeholder={tr("Artiest, album of nummer")}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setKeyboard(true)}
                />
                {query && (
                  <button
                    aria-label={tr("Wis zoekopdracht")}
                    onClick={() => setQuery("")}
                  >
                    <Icon name="close" size={wall?26:16} />
                  </button>
                )}
              </label>}
              <small>{tr("ZOEKEN IN VOORBEELDMUZIEK")}</small>
              <div className="m2-list">
                {sample.length ? (
                  sample.map((t) => (
                    <button key={t.id} disabled={pending} onClick={() => {command({type:'queue-select',id:t.id});go('playing');}}>
                      <strong>{t.title}</strong>
                      <span>{t.artist}</span>
                      <small>›</small>
                    </button>
                  ))
                ) : (
                  <p>{tr("Geen resultaten voor “")}{tr(query)}{tr("”. Probeer Tycho.")}</p>
                )}
              </div>
            </div>
            {!wall&&<div className="m2-keyboard" aria-label={tr("Schermtoetsenbord")}>
              {keyboard ? (
                <>
                  <div className="m2-keyboard-title">{tr("Zoeken zonder telefoon")}<button onClick={() => setKeyboard(false)}>{tr("Verberg")}</button>
                  </div>
                  {["qwertyuiop", "asdfghjkl", "zxcvbnm"].map((row) => (
                    <div key={row}>
                      {[...row].map((k) => (
                        <button
                          aria-label={tr(`Toets ${k}`)}
                          key={k}
                          onClick={() => setQuery((q) => q + k)}
                        >
                          {tr(k)}
                        </button>
                      ))}
                    </div>
                  ))}
                  <div>
                    <button
                      className="m2-space"
                      onClick={() => setQuery((q) => q + " ")}
                    >{tr("Spatie")}</button>
                    <button
                      aria-label={tr("Backspace")}
                      onClick={() => setQuery((q) => q.slice(0, -1))}
                    >
                      <Icon name="backspace" />
                    </button>
                    <button onClick={() => setKeyboard(false)}>{tr("Gereed")}</button>
                  </div>
                </>
              ) : (
                <button onClick={() => setKeyboard(true)}>{tr("Toon toetsenbord")}</button>
              )}
            </div>}
          </div>
        ) : page === "queue" ? (
          <div className="m2-queue">
            <div className="m2-section-label">
              {tr(playback.queue.length-(queueUndo?.kind==='remove'?1:0))}{tr(" nummers")}{queueLeft>=60&&<b className="m2-queue-left">{translateFormat('{time} left',{time:queueLeft>=3600?`${Math.floor(queueLeft/3600)} h ${Math.round(queueLeft%3600/60)} min`:`${Math.round(queueLeft/60)} min`})}</b>}{tr(" ")}
              <span>
                {tr(simulated
                  ? "Gedeelde simulatorwachtrij"
                  : spotifyActive?"Spotify queue":"Music Assistant queue")}
              </span>
              {queueAdded.count>0&&<span className="m2-queue-added" role="status" key={queueAdded.at}>{translateFormat(queueAdded.by==='radio'?'+{count} added by track radio':queueAdded.by==='keep'?'+{count} added by keep playing':'+{count} added',{count:queueAdded.count})}</span>}
            </div>
            {/* 3.30.4: a balanced shuffle of the waiting songs, written to Music Assistant's queue. */}
            {wall&&!spotifyActive&&playback.queue.length-playback.index>2&&<button className="m2-queue-shuffle" disabled={!control||pending} aria-busy={pendingAction==='queue-shuffle'} onClick={()=>command({type:'queue-shuffle'})}><Icon name="shuffle" size={wall?26:18}/>{tr('Shuffle the queue')}</button>}
            {spotifyActive&&<p className="spotify-queue-info">{tr("Manage the Spotify queue in the Spotify app. Available transport controls remain below.")}</p>}
            <div className="m2-list" ref={queueList}>
              {queueDrag.ordered.map((t, i) => (
                <div className="m2-queue-row" data-removing={queueUndo?.kind==='remove'&&queueUndo.id===t.id||undefined} data-queue-row {...((wall?i:offset+i)>queueFixed&&!spotifyActive&&control&&!pending?queueDrag.row(i,t):{})} key={t.id} data-current={(wall?i:offset+i)===playback.index} data-added={queueAdded.ids.has(t.id)||undefined}>
                  <span>
                    {tr(offset + i === playback.index
                      ? "▶"
                      : String(offset + i + 1).padStart(2, "0"))}
                  </span>
                  {spotifyActive?<div className="spotify-queue-item"><strong>{t.title}</strong><small>{t.artist}</small></div>:<button
                    disabled={!control || pending || t.id==='none'} aria-busy={pendingAction==='queue-select'&&pendingItem===t.id}
                    onClick={async() => {await command({ type: "queue-select", id: t.id });}}
                  >
                    <strong>{t.title}</strong>
                    <small>{t.artist}</small>
                  </button>}
                  <span>{tr(duration(t.duration))}</span>
                  {/* 3.30.5: a grip of three lines; hold it and drag the song to its new place. */}
                  {!spotifyActive&&((wall?i:offset+i)<=queueFixed?<span className="m2-queue-grip" aria-hidden="true" title={(wall?i:offset+i)>playback.index?tr('This song is already on its way. It keeps its place.'):undefined}/>:<button className="m2-queue-grip" aria-label={translateFormat('Hold and drag to move {name}',{name:t.title})} aria-busy={pendingAction==='queue-move'&&pendingItem===t.id} disabled={!control||pending} {...queueDrag.grip(i,t)}><Icon name="grip" size={wall?30:18}/></button>)}
                  {!spotifyActive&&((wall?i:offset+i)===playback.index?<span className="m2-queue-remove-spacer" aria-hidden="true"/>:<button
                    data-no-hold aria-label={translateFormat('Remove {name}',{name:t.title})}
                    aria-busy={pendingAction==='queue-remove'&&pendingItem===t.id}
                    disabled={
                      !control ||
                      (wall?i:offset+i) === playback.index ||
                      pending
                    }
                    onClick={() => wall?removeLater(t):command({ type: "queue-remove", id: t.id })}
                  >
                    <Icon name="close" size={wall?26:16} />
                  </button>)}
                </div>
              ))}
            </div>
            {/* 3.30.5: Undo for a removed or moved song, a few seconds long. Below the list and sticky, so it never shifts the rows under a finger. */}
            {queueUndo&&<div className="m2-queue-undo" role="status"><span>{translateFormat(queueUndo.kind==='remove'?'Removed {name}':'Moved {name}',{name:queueUndo.title})}</span><button onClick={undoQueue}><Icon name="undo" size={wall?24:16}/>{tr('Undo')}</button></div>}
            {!wall&&<div className="m2-pagination">
              <button
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - 3))}
              >{tr("‹ Vorige")}</button>
              {/* 3.30.4: on the short screen the shuffle sits in the page row, so the queue still fits. */}
              {!spotifyActive&&playback.queue.length-playback.index>2&&<button className="m2-queue-shuffle-small" disabled={!control||pending} aria-busy={pendingAction==='queue-shuffle'} aria-label={tr('Shuffle the queue')} onClick={()=>command({type:'queue-shuffle'})}><Icon name="shuffle" size={16}/></button>}
              <span>
                {tr(Math.floor(offset / 3) + 1)} /{tr(" ")}
                {tr(Math.ceil(playback.queue.length / 3))}
              </span>
              <button
                disabled={offset + 3 >= playback.queue.length}
                onClick={() => setOffset(offset + 3)}
              >{tr("Volgende ›")}</button>
            </div>}
          </div>
        ) : page === "rooms" ? (
          <Rooms offline={offline} controlToken={deviceUpdates?.info?.controlToken} onSnapshot={setSnapshot} onSetup={()=>{setSettingsPage(13);go('settings');}}/>
        ) : page === "settings" ? (
          <div className="m2-settings">
            <SettingsPages
              onClose={()=>navigate(()=>{setPage('playing');setDetail(null);setMessage('');})}
              onReplayStartup={onReplayStartup}
              offline={offline}
              initialPage={settingsPage}
              onPageChange={setSettingsPage}
              snapshot={snapshot}
              onSnapshot={setSnapshot}
              prefs={prefs}
              update={update}
              themePreferences={themePreferences}
              theme={theme}
              setThemePreferences={setThemePreferences}
            />
          </div>
        ) : (
          bluetoothActive?<BluetoothPlaying track={playback.queue[0]} device={phone} onSettings={()=>{setSettingsPage(13);go('settings');}}/>:<div className="m2-playing" ref={playingRef} data-visualizer={!video&&visualizerOn} data-effects={effectsOn&&!video||undefined}>{beatLooksOn&&prefs.beatGlow&&!visualizerOn&&<BeatGlow source={beat.source}/>}{effectsOn&&!video&&<VisualEffects genres={current?.genres} active={startupReady&&device.displayAwake!==false&&!sleeping&&!installBusy&&!offline} playing={playback.playing&&!muted} lowPower={prefs.lowPower} legacy={prefs.presentationProfile==='pi3'} reduced={prefs.animations==='off'} timing={prefs.timing} timeline={playback}/>}
            {simulated ? (
              <Cover index={playback.index} />
            ) : (
              <Artwork src={shown.artwork} alt={shown.title} loading={skipLoading} back={snapshot.mode==='music-assistant'&&shown.id!=='none'?<AlbumBack track={shown} open={coverFlipped}/>:null} flipped={coverFlipped} onFlip={setCoverFlipped}/>
            )}
            {beatLooksOn&&prefs.beatPulse&&!visualizerOn&&<PulseRing source={beat.source}/>}
            <div className="m2-track">
              {/* 3.28.4: source and radio as one quiet line above the title (owner, 7 December 2026: cleaner and better aligned). */}
              <div className="np-source-row">
                <button className="source-caption source-chip" onClick={()=>setSourceOpen(true)} aria-label={tr("Change music source")}><Icon name={spotifyActive?"speaker":source==='none'?"more":"library"} size={20}/><span>{tr(spotifyActive?"Spotify Connect":source==='none'?"Music sources":simulated?"SIMULATIE":"Music Assistant")}</span><Icon name="back" size={16} className="source-chip-arrow"/></button>
                {snapshot.mode==='music-assistant'&&<TrackRadioBadge playback={snapshot.playback}/>}
                {snapshot.mode==='music-assistant'&&queueAdded.by==='keep'&&!trackRadioOn(snapshot.playback)&&<p className="track-radio-badge keep-playing-badge" role="status" key={queueAdded.at}><Icon name="infinity" size={18}/><b>{tr('Keep playing')}</b><span>{translateFormat('+{count} similar songs',{count:queueAdded.count})}</span></p>}
              </div>
              <TrackText as="h2" text={tr(shown.title)} kind="title"/>
              {spotifyActive&&!snapshot.spotify?.connected&&<p>{tr('Open Spotify on your phone and choose TuneBox in the device list.')}</p>}
              {source==='none'&&<button className="source-caption" onClick={()=>setSourceOpen(true)}>{tr("Choose a music source")}</button>}
              <TrackText text={shown.artist} kind="artist"/>
              <TrackText text={shown.album} kind="album"/>
              {/* 3.28.13 (owner: "Focus op muziek"): with nothing playing, Now Playing offers a way straight into music. */}
              {snapshot.mode==='music-assistant'&&shown?.id==='none'&&!spotifyActive&&!bluetoothActive&&<MusicStart onPick={c=>{if(c==='search'){go('search');return;}const view={Playlists:{kind:'playlists'},Radio:{kind:'radios'},Favorieten:{kind:'tracks',favorite:true},Albums:{kind:'albums'}}[c];setLiveViews(v=>({...v,library:view}));setCategory(c);go('library');}}/>}
              {snapshot.mode==='music-assistant'&&snapshot.listening&&!spotifyActive&&!bluetoothActive&&<ListeningNote listening={snapshot.listening} onRooms={()=>go('rooms')} controlToken={deviceUpdates?.info?.controlToken} onSnapshot={setSnapshot} onUnlock={()=>{setSettingsPage(21);go('settings');}}/>}
              {shown?.id!=='none'&&<PlaybackSeekControl active={startupReady&&device.displayAwake!==false&&!sleeping} playback={playback} duration={current.duration} disabled={!control||!current.duration||prefs.seekEnabled===false||(!simulated&&!['seek','queue_seek'].some(c=>playback.capabilities?.includes(c)))} onSeek={value=>command({type:'seek',position:value})}/>}
            </div>
            <aside>
              <div className="m2-artwork-controls">{snapshot.mode==='music-assistant'&&<LikeTrack inRow snapshot={snapshot} controlToken={deviceUpdates?.info?.controlToken} offline={offline}/>}{!wall&&<SongRadio snapshot={snapshot} offline={offline} onSnapshot={setSnapshot}/>}{!spotifyActive&&source!=='none'&&(video||snapshot.videoConfigured!==false)&&<button
                className="m2-video-toggle"
                disabled={prefs.lowPower}
                aria-pressed={video}
                aria-label={tr(videoLabel)}
                title={tr(videoLabel)}
                onClick={() => update('artwork',video?'cover':'video')}
              >
                <Icon name="film" size={30} />
              </button>}
              {!effectsOn&&!spotifyActive&&source!=='none'&&!snapshot.audioSuspended&&<button className="m2-visualizer-toggle" data-mode={prefs.visualizer} aria-label={tr("Switch visualizer")} aria-pressed={visualizerOn} title={tr(visualizerPending?"Opening visualizer…":!visualizerOn?"Turn on visualizer":prefs.visualizer==="meters"?"Meters":prefs.visualizer==="light"?"Light bars":"Spectrum")} disabled={visualizerPending} aria-busy={visualizerPending} onClick={toggleVisualizer}><Icon name="visualizer" size={34} className={visualizerPending?"is-spinning":""}/></button>}{snapshot.mode==="music-assistant"&&<ShareSong snapshot={snapshot} prefs={prefs}/>}</div>
              {video ? (
                <div className="m2-video">
                  <VideoArtwork snapshot={snapshot} prefs={prefs} offline={offline} onConfigure={()=>{setSettingsPage(16);go('settings');}}/>
                </div>
              ) : visualizerOn ? (
                <AudioVisualizer sensitivity={prefs.visualizerSensitivity} response={prefs.visualizerResponse} lowPower={prefs.lowPower} timing={prefs.timing} timeline={playback} mode={prefs.visualizer} bands={prefs.visualizerBands} offline={offline} awake={startupReady&&device.displayAwake!==false&&!sleeping} paused={!playback.playing||playback.muted===true}/>
              ) : wall ? null : (
                <SkinPanel
                  skin={
                    presets.some((p) => p.id === theme.id)
                      ? theme.id
                      : "reference-dark"
                  }
                  theme={theme}
                  snapshot={snapshot}
                  offline={offline}
                />
              )}
            </aside>
            {wall&&prefs.nowPlayingLook==='widgets'&&<NowPlayingWidgets snapshot={snapshot} prefs={prefs} offline={offline} onOpen={target=>{if(target==='remote'){setParty(true);return;}if(target==='queue'||target==='rooms'){if(nav.includes(target))go(target);else setSourceOpen(true);}else{const section=settingsSections.find(s=>s[0]===(target==='remote'?'connections':target));if(section){setSettingsPage(section[3]);go('settings');}}}}/>}
          </div>
        )}
      </section>
      {party&&<PartySheet snapshot={snapshot} onClose={()=>setParty(false)} onRooms={()=>go('rooms')}/>}
      {sourceOpen&&<React.Suspense fallback={<div role="status">{tr('Opening music sources…')}</div>}><SourcePicker snapshot={snapshot} offline={offline} onClose={()=>setSourceOpen(false)} onSetup={id=>{setSourceOpen(false);setSourceJourney(id);}}/></React.Suspense>}
      {sourceJourney&&<React.Suspense fallback={<div role="status">{tr("Opening setup…")}</div>}><SourceJourney id={sourceJourney} snapshot={snapshot} offline={offline} onClose={()=>setSourceJourney(null)} onComplete={()=>{setSourceJourney(null);go('playing');}}/></React.Suspense>}
      {snapshot.sources?.software?.busy&&<aside className="source-task-status" role="status"><span className="ui-spinner"/>{tr('Installing source software…')}<button onClick={()=>setSourceJourney(snapshot.sources.software.kind==='spotify'?'spotify':'music-local')}>{tr('Show progress')}</button></aside>}
      <BluetoothPairing state={snapshot.bluetooth}/>
      {snapshot.playerBlocked&&page!=='settings'&&!spotifyActive&&!bluetoothActive&&<div className="player-blocked" role="alert"><div><strong>{tr('Local player stopped: automatic power setup is blocked')}</strong><span>{tr('Last attempt')}: {tr(snapshot.playerBlocked.reason)}</span><span>{tr('Repair power setup, or turn off “Keep these settings after restart”, in Sensors.')}</span></div><button onClick={()=>{setSettingsPage(17);go('settings');}}>{tr('Open Sensors')}</button></div>}
      {page!=='settings'&&!spotifyActive&&!bluetoothActive&&<LocalControl showDialog={startupReady&&!sourceJourney&&!sourceOpen} snapshot={snapshot} token={deviceUpdates?.info?.controlToken} onSnapshot={setSnapshot} offline={offline}/>}
      {/* 3.29.9: both player-bar tabs stay mounted and travel together with the bar; the stylesheet shows the right one. */}
      {autoHideFooter&&<button className="m2-footer-hide m2-edge-pull" data-direction="down" aria-label={tr("Hide player controls")} inert={footerHidden} aria-hidden={footerHidden||undefined} onClick={hideFooter}><Icon name="chevron" size={30}/></button>}
      {autoHideFooter&&<button className="m2-footer-pull" aria-label={tr("Show player controls")} inert={!footerHidden} aria-hidden={!footerHidden||undefined} onPointerDown={e=>{e.preventDefault();edgeDrag(e,{edge:'bottom',shown:false,bar:footerRef.current,onTap:showFooter,onShow:showFooter,follow:followFooter});}} onClick={e=>{if(e.detail===0)showFooter();}}><span className="m2-edge-pull" data-direction="up"><Icon name="chevron" size={30}/></span></button>}
      {/* 3.29.1: with the player bar hidden on Settings, Now Playing stays one tap away next to the pull. */}
      {autoHideFooter&&footerHidden&&page==='settings'&&<button className="m2-settings-return" aria-label={tr("Open Nu spelen")} onClick={()=>go("playing")}><Icon name="back" size={22}/><span>{tr('Now Playing')}</span></button>}
      <footer ref={footerRef} className="m2-player" data-wall-volume={wall||undefined} inert={autoHideFooter&&footerHidden} aria-hidden={autoHideFooter&&footerHidden||undefined} onPointerDown={autoHideFooter&&!footerHidden?e=>{if(!startsOnControl(e))edgeDrag(e,{edge:'bottom',shown:true,bar:footerRef.current,onHide:hideFooter,follow:followFooter});}:undefined}>
        {!(wall&&page==='playing')&&(
        <button
          className="m2-current"
          onClick={page==='playing'?undefined:() => go("playing")}
          disabled={page==='playing'}
          aria-label={tr("Open Nu spelen")}
        >
          <span className="m2-current-cover" key={shown.id}>
            {simulated ? (
              <Cover index={playback.index} small />
            ) : (
              <Artwork src={shown.artwork} alt={shown.title} loading={skipLoading} />
            )}
          </span>
          <span key={'text-'+shown.id} className="m2-current-text">
            {page!=='playing'&&<span className="m2-return"><Icon name="back" size={20}/>{tr('Now Playing')}</span>}
            <strong>{shown.title}</strong>
            <small>{shown.artist}</small>
          </span>
        </button>
        )}
        <div className="m2-transport">
          <button
            aria-label={tr("Vorig nummer")} aria-busy={pendingAction==='previous'}
            disabled={pending || (spotifyActive ? offline || !sourceCan(snapshot,"previous") : bluetoothActive ? offline || !phone?.controls : !control)}
            onClick={() => command({ type: "previous" })}
          >
            <Icon name="previous" />
          </button>
          <button
            className="m2-play"
            aria-label={tr(playback.playing ? "Pauze" : "Afspelen")} aria-busy={['play','pause'].includes(pendingAction)}
            disabled={pending || (spotifyActive ? offline || !sourceCan(snapshot,playback.playing?"pause":"play") : bluetoothActive ? offline || !phone?.controls : !control)}
            onClick={() =>
              command({ type: playback.playing ? "pause" : "play" })
            }
          >
            <Icon key={playback.playing?"pause":"play"} className="m2-play-icon" name={playback.playing ? "pause" : "play"} />
          </button>
          <button
            aria-label={tr("Volgend nummer")} aria-busy={pendingAction==='next'}
            disabled={pending || (spotifyActive ? offline || !sourceCan(snapshot,"next") : bluetoothActive ? offline || !phone?.controls : !control)}
            onClick={() => command({ type: "next" })}
          >
            <Icon name="next" />
          </button>
        </div>
        <div
          className="m2-player-status"
          role="status"
          data-message={message||notice?'shown':undefined}
          data-feedback={
            offline || notice || device.faults.length
              ? "attention"
              : pending||mutePending
                ? "pending"
                : "idle"
          }
        >
          {tr(message ||
              notice ||
              (offline
                ? "Geen verbinding"
                : device.faults.length
                  ? "Apparaatfout · fysieke versterker uit"
                  : simulated
                    ? "SIMULATIE · GEEN AUDIO"
                    : ""))}
        </div>
        {wall&&<FooterInfo snapshot={snapshot} prefs={prefs} offline={offline}/>}
        {wall&&snapshot.mode==='music-assistant'&&!bluetoothActive&&<SongRadio variant="footer" snapshot={snapshot} offline={offline} onSnapshot={setSnapshot}/>}
        {!wall&&hasMute&&<button
          className="m2-mute"
          aria-label={tr(muted ? "Geluid aan" : "Dempen")}
          aria-busy={mutePending||pendingAction==='mute'}
          aria-pressed={!!muted}
          disabled={!canMute}
          onClick={toggleMute}
        >
          <Icon name={muted ? "mute" : "volume"} />
        </button>}
        <TouchVolume
          footerFeedback={wall}
          popup={wall}
          popupMs={prefs.volumePopupMs??2500}
          scope={volumeScope(snapshot)}
          value={volume}
          muted={muted}
          onMute={wall&&hasMute?toggleMute:undefined}
          muteBusy={mutePending||pendingAction==='mute'}
          muteTarget={muteTarget}
          muteDisabled={!canMute}
          target={volumeRequests.target}
          onValue={requestVolume}
          disabled={!canVolume}
          limit={bluetoothActive&&!snapshot.outputVolume?.supported?Math.min(bluetooth.limit,localVolumeLimit(snapshot)):localVolumeLimit(snapshot)}
          mode={wall?'linear':prefs.volumeControl}
          step={1}
          dragLimit={prefs.volumeDragLimit??60}
          compact={wall&&page!=='playing'}
          sensitivity={snapshot.preferences?.speakers?.sensitivity}
        />
      </footer>
      {!spotifyActive&&<OutputVolumeSetup snapshot={snapshot} token={deviceUpdates?.info?.controlToken} onSnapshot={setSnapshot}/>}
    </main>
  );
}
/** 3.26: Now Playing with Bluetooth as the source. The instructions sit behind a question mark (owner, 2 December 2026). */
function BluetoothPlaying({track,device,onSettings}){
  const [help,setHelp]=useState(false),art=useBluetoothArtwork(track);
  return <div className="bluetooth-playing" data-art={art?true:undefined}>{art?<Artwork src={art} alt={track.title}/>:<Icon name="bluetooth" size={90}/>}<div>{device?.name&&<small className="bluetooth-source">{translateFormat('Playing from {device}',{device:device.name})}</small>}<h2>{track.title}</h2><p>{track.artist}</p>
    <div className="bluetooth-playing-actions"><button onClick={onSettings}>{tr('Bluetooth settings')}</button><button className="bluetooth-help" aria-label={tr('How Bluetooth works')} onClick={()=>setHelp(true)}><Icon name="help" size={28}/></button></div></div>
    {help&&<Modal className="bluetooth-help-dialog" label="How Bluetooth works" onCancel={()=>setHelp(false)}><h3>{tr('How Bluetooth works')}</h3><ul>
      <li>{tr('Choose music on your device.')}</li>
      <li>{tr('Play, pause and skip with the buttons at the bottom of this screen.')}</li>
      <li>{tr('Set the volume on TuneBox. The volume buttons on your device do nothing here.')}</li>
      <li>{tr('Back to Music Assistant: Bluetooth settings → Switch back to Music Assistant.')}</li>
    </ul><button onClick={()=>setHelp(false)}>{tr('Close')}</button></Modal>}
  </div>;
}
/** 3.26.1: cover art for Bluetooth. The device sends title and artist; Music Assistant is asked for the matching song
 * and its cover. Nothing is shown when it is not found (podcasts, videos), then the Bluetooth icon stays. */
function useBluetoothArtwork(track){
  const key=track?.title&&track.title!=='Bluetooth audio'?track.title+'\u0000'+(track.artist||''):'';
  const [art,setArt]=useState(null);
  useEffect(()=>{
    setArt(null);if(!key)return;const controller=new AbortController();
    const t=setTimeout(()=>{fetch('/api/library/artwork-for?'+new URLSearchParams({title:track.title,artist:track.artist||''}),{cache:'no-store',signal:controller.signal}).then(r=>r.ok?r.json():null).then(v=>{if(typeof v?.artwork==='string'&&/^\/api\/artwork\/[a-f0-9]{64}$/.test(v.artwork))setArt(v.artwork);}).catch(()=>{});},400);
    return()=>{clearTimeout(t);controller.abort();};
  },[key]);
  return art;
}

/** 3.28.11: selecting a group only controls it; say when this TuneBox is not playing along, and why. */
// 3.29.1: a compatible room gets a real "Play along" button instead of only a pointer to Rooms.
function ListeningNote({listening,onRooms,controlToken,onSnapshot,onUnlock}){
 const canJoin=listening.reason==='not-joined';
 return <div className="listening-note" role="status"><Icon name="speaker" size={20}/><span><b>{translateFormat('You control {room}. TuneBox is not playing along.',{room:listening.name})}</b> {tr(canJoin?'Tap Play along to hear it here too.':listeningReasons[listening.reason]||listeningReasons['not-joined'])}</span>{canJoin?<PlayAlong autoOpenKey={'listen:'+listening.name} controlToken={controlToken} onSnapshot={onSnapshot} onRooms={onRooms} onUnlock={onUnlock}/>:<button onClick={onRooms}>{tr('Rooms')}</button>}</div>;
}
/** 3.28.13: quick ways into the music when nothing is playing. */
function MusicStart({onPick}){
 const tiles=[['Playlists','library','Playlists'],['Radio','radio','Radio'],['Favorieten','heart','Favorieten'],['Albums','discover','Albums'],['search','search','Zoeken']];
 return <div className="music-start" role="navigation" aria-label={tr('Start music')}><p>{tr('Nothing is playing yet. Where shall we start?')}</p><div>{tiles.map(([id,icon,label])=><button key={id} type="button" onClick={()=>onPick(id)}><Icon name={icon} size={30}/><span>{tr(label)}</span></button>)}</div></div>;
}
