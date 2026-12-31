import {updateRestart,restartBlocksControls} from './update-status.js';
import {RestartWatch} from './restart-watch.js';
import {PlaybackDiagnostics} from './playback-diagnostics.js';
import {settingsAttention} from '../shared/interface.js';
import {LocalAudio} from './local-audio.js';
import {LocalPauseStore,MusicRecovery,restoreAfterBoot} from './music-recovery.js';
import {AmpLevelGuard} from './amp-level.js';
import {OutputVolume} from './output-volume.js';
import {InstallDim} from './install-dim.js';
import {screenOffDue} from '../shared/screen-off.js';
import {RestPhoto,restPhotoLimits} from './rest-photo.js';
import {nextPowerHistory,powerDrop} from '../shared/power-history.js';
import {SyncProfiles,synchronizationContext,playbackRoute} from './sync-profiles.js';
import {AutomaticSound} from './automatic-sound.js';
import {AudioAnalysis} from "./audio-analysis.js";
import {AudioFrames} from './audio-frames.js';
import { DisplayStore } from './display-store.js';
import { VideoLibrary } from './video-library.js';
import {YoutubeService} from './youtube-service.js';
import {requestPolicy,applianceCsp} from './request-policy.js';
import {bluetoothState} from './bluetooth-state.js';
import {SpotifyClient} from './spotify-client.js';
import {SpotifyArtwork} from './spotify-artwork.js';
import {SourceSwitch} from './source-switch.js';
import {SourcePhoneSetup} from './source-phone-setup.js';
import {sourceSession} from '../shared/listening-sources.js';
import {softwareStatus} from '../deploy/manager/source-software.mjs';
import {createHash} from 'node:crypto';
import {saveSpotifyArchive,fetchSpotifyArchive} from './spotify-archive.js';
import {createWriteStream,mkdirSync} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {Transform} from 'node:stream';
import { readFileSync, writeFileSync, renameSync,existsSync,rmSync } from 'node:fs';
import {join} from 'node:path';
import {PresencePolicy} from './presence.js';
import {PreferencesStore} from './preferences-store.js';
import {HostTelemetry} from './host-telemetry.js';
import {DebugLog} from './debug-log.js';
import {roomProfile,roomDefaults} from '../shared/room-measurement.js';
import {DeviceSecurity} from './security.js';
import {prepareMeasurement} from './measurement-prepare.js';
import {localOutputIdle} from '../deploy/ota/policy.mjs';
import {readPlayerStartupBlock} from './player-block.js';
import {RemoteAccess,remoteAddress,remoteView,remoteEvent,remoteQueueOptions,remoteRooms} from './remote-control.js';
import {createServer} from 'node:http';
import {finished} from 'node:stream/promises';
import {timingSafeEqual,randomUUID} from 'node:crypto';
import {deviceRequest,controlToken,validDeviceRequest} from "./device-client.js";
import {simulatedDevice} from "./simulated-device.js";
import {updateStatus, deploymentCommit} from "./update-status.js";
import {ManualUpdate} from './manual-update.js';
import { MusicLibrary } from "./music-library.js";
import { ArtworkCache } from "./artwork.js";
import { readSensorTelemetry } from "./sensor-telemetry.js";
import { BootStore } from "./boot-store.js";
import { bootInventory } from "./boot-inventory.js";
import { bootReport, BootMonitor } from "../shared/boot.js";
import { release } from "../shared/release.js";
import { snapshotWriter } from "./event-stream.js";
import express from "express";
import { fileURLToPath } from "node:url";
import { DeviceRuntime, runScenario, scenarios } from "../shared/runtime.js";
import { musicConfig } from "./ma-config.js";
import { LiveMusicService } from "./ma-service.js";
import {MultiroomService} from './multiroom.js';
import {BootRooms} from './boot-rooms.js';
import {RoomSelection} from './room-selection.js';
import {crossfadeState,crossfadeValues} from '../shared/crossfade.js';
import {savedVolumeLimit} from '../shared/volume.js';
import {voicingLevelDrop,curveLevelDrop} from '../shared/dsp-loudness.js';
import {listeningState} from '../shared/listening.js';
import {physicalButtonAction} from '../shared/button-settings.js';
import {updateElapsed} from './update-timing.js';
import {DevicePreparation,prepareLocalPlayback,waitForDim} from './device-preparation.js';
import {QueueResume} from './queue-resume.js';
import {validateRequest} from '../shared/device-manager.js';
import {controlTarget,requireControlTarget} from '../shared/control-target.js';
import {musicLikeState,installMusicLikes,likeCurrent} from './music-likes.js';
import {PlayerHeal} from './player-heal.js';
import {TickCheck} from './tick-check.js';
const startupStore = new BootStore(
  process.env.DAW_STATE_DIR || ".tunebox-state",
);
const liveBootMonitor = new BootMonitor();
const displayStore = new DisplayStore(process.env.DAW_STATE_DIR || '.tunebox-state');
const videos = new VideoLibrary(process.env.DAW_STATE_DIR || '.tunebox-state');
let displayConfiguration = displayStore.load();
const stateDirectory=process.env.DAW_STATE_DIR||'.tunebox-state';
let previousAudio=false;try{previousAudio=JSON.parse(readFileSync(join(stateDirectory,'audio-analysis.json'),'utf8')).enabled===true;}catch{}
const preferences=new PreferencesStore(stateDirectory,{display:displayConfiguration,audioEnabled:previousAudio});
const security=new DeviceSecurity(stateDirectory);
const remote=new RemoteAccess(stateDirectory);
const restPhoto=new RestPhoto(stateDirectory);
// Highest PD contract read on this TuneBox; a later lower contract gets an explanation (read-only, never requests power).
const powerHistoryPath=join(stateDirectory,'power-history.json');
let powerHistory=(()=>{try{return JSON.parse(readFileSync(powerHistoryPath,'utf8'));}catch{return {};}})();
const updatePowerHistory=(now=Date.now())=>{const next=nextPowerHistory(powerHistory,host.value.power,now);if(next.highestWatts!==powerHistory.highestWatts){try{writeFileSync(powerHistoryPath+'.tmp',JSON.stringify({...next,lowerSince:null})+'\n',{mode:0o600});renameSync(powerHistoryPath+'.tmp',powerHistoryPath);}catch{}}powerHistory=next;};
const host=new HostTelemetry();
const debug=new DebugLog(stateDirectory);
const presence=new PresencePolicy(process.env.DAW_PRESENCE_FILE);
displayConfiguration=preferences.get().display;
let inventory = bootInventory();
const config = musicConfig(),
  app = express(),
  runtime = new DeviceRuntime(Date.now(), startupStore.load()),
  clients = new Set();
runtime.displayTimeoutMs = displayConfiguration.timeoutSeconds === 0 ? Infinity : displayConfiguration.timeoutSeconds * 1000;
// 3.21.0 hotfix: PCM measurement is suspended unless DAW_PCM_ANALYSIS=on (see docs/update-3-21-0.md).
const audioAnalysis=new AudioAnalysis({suspended:process.env.DAW_PCM_ANALYSIS!=='on',onStatus:status=>{runtime.record(Date.now(),"audio-analysis",runtime.device.mode,"Local PCM measurement: "+status);broadcast();}});
const localPlayerId=audioAnalysis.playerId||config.playerId;
// 3.23 (owner, 2 December 2026): right after a cold boot TuneBox went to screen rest or screen off at once. After a
// cold boot the screen now stays awake for at least 15 minutes without input, and the rest and screen-off timers
// start counting only from then. An app restart later in the same boot keeps the normal timers.
const coldBootHoldMs=15*60*1000;
try{const pi=/Raspberry Pi/.test(readFileSync('/proc/device-tree/model','utf8')),uptime=Number(readFileSync('/proc/uptime','utf8').split(' ')[0]);if(pi&&Number.isFinite(uptime)&&uptime<600)runtime.restHoldUntil=Date.now()+coldBootHoldMs;}catch{}
const roomSelection=new RoomSelection({directory:stateDirectory});
const queueResume=new QueueResume({directory:stateDirectory});
const selectionContext=()=>({serverUrl:config.url,localId:localPlayerId,fallbackId:config.playerId});
const music =
  config.mode === "music-assistant" ? new LiveMusicService(config,{initialPlayerId:roomSelection.initial(selectionContext()),startupFallbackId:localPlayerId,localVolumeId:audioAnalysis.playerId||null,localOutput:()=>outputVolume?.state}) : null;
music?.on('player-selected',id=>roomSelection.save(selectionContext(),id));
if(music)music.setVolumeLimit(savedVolumeLimit(preferences.get(),music.defaultVolumeLimit));
music?.wantKeepPlaying(preferences.get().prefs?.keepPlaying!==false);
const multiroom = new MultiroomService(music,{localId:localPlayerId,localOutput:()=>outputVolume?.state});
// Owner 22 Nov 2026: after a reboot leave multiroom and control the own player again; show a notice.
const bootRooms=new BootRooms({multiroom,directory:stateDirectory});
const restartWatch=new RestartWatch({directory:stateDirectory});
const restartBeat=setInterval(()=>restartWatch.heartbeat(),60000);restartBeat.unref?.();
music?.on('change',()=>{if(bootRooms.pending())bootRooms.check().then(r=>{if(r)broadcast();}).catch(()=>{});});
const standalone=!music&&(config.mode==='standalone'||existsSync('/opt/daw-one/deployment-target'));
const spotify=new SpotifyClient({onChange:()=>broadcast()});
const spotifyArtwork=new SpotifyArtwork();
let sourceSwitch=null;
const sourcePhone=new SourcePhoneSetup();let sourcePhoneExpiry=null;
const library = music ? new MusicLibrary(music) : null;
const localAudio=new LocalAudio(music,multiroom,{onChange:()=>{automaticSound.schedule();broadcast();}});
const youtube = new YoutubeService(music,stateDirectory);
const artwork = music ? new ArtworkCache(config) : null;
runtime.dispatch({ type: "boot-complete" });
let buttonWakeId=null,buttonShutdown=null,buttonBusy=false,preparation=null,videoRevision=0,outputVolume=null;
// 3.30.9: the built-in tick check (read-only). Context is read once at its start.
let tickTrack=null;
const tickCheck=new TickCheck({onChange:()=>broadcast(),context:()=>{const dsp=publicAutomaticDsp(),out=outputVolume?.status()||{},s=runtime.snapshot();return {automaticSound:dsp.settings?.enabled===true,makeUpDb:Number.isFinite(out.compensationDb)?out.compensationDb:null,volume:Number.isInteger(out.value)?out.value:null,source:bluetoothState().active?'bluetooth':spotify.status().active?'spotify':s.mode||null,audioAnalysis:audioAnalysis.enabled===true};}});
const tickCheckBrief=()=>{const v=tickCheck.status();return {state:v.state,ticks:v.ticks,secondsLeft:v.secondsLeft,summary:v.result?.summary||null};};
const syncProfiles=new SyncProfiles(stateDirectory);
const publicAutomaticDsp=()=>{try{const raw=readFileSync('/run/daw-one-dsp/status.json','utf8');return raw.length<16384?JSON.parse(raw):{};}catch{return {};}};
const synchronizationRunning=()=>{try{const s=JSON.parse(readFileSync('/var/lib/daw-one-sync/status.json','utf8'));return ['queued','measuring','analysing'].includes(s.phase)&&Number.isFinite(s.observedAt)&&Math.abs(Date.now()-s.observedAt)<35000;}catch{return false;}};
const roomMeasurementRunning=()=>{try{const s=JSON.parse(readFileSync('/var/lib/daw-one-measurement/status.json','utf8'));return ['queued','measuring-left','measuring-right','analysing'].includes(s.phase)&&Number.isFinite(s.observedAt)&&Math.abs(Date.now()-s.observedAt)<90000;}catch{return false;}};
let routeCache={at:0,value:null};
function syncContext(){
 if(performance.now()-routeCache.at>500||!routeCache.at)routeCache={at:performance.now(),value:playbackRoute()};
 const rooms=multiroom.status(),audio=audioAnalysis.get({selectedId:music?.playerId});
 return synchronizationContext({rooms,playback:music?.playback,audio,route:routeCache.value,connected:music?.status==='connected',bluetooth:bluetoothState().active,busy:multiroom.busy||music?.controlBusy===true});
}
const localPauseStore=new LocalPauseStore({directory:stateDirectory});
let localStandby=localPauseStore.value,localVolume={level:100,active:false},musicRecovery=null,playbackDiagnostics=null;
function rememberLocalStandby(value,{automatic=false}={}){localStandby=value===true;if(!localPauseStore.save(localStandby,{automatic}))console.warn('Local pause state could not be saved.');}
// Whether any video artwork can appear: an uploaded or linked video, or automatic YouTube videos with consent.
let videoConfiguredCache={key:null,value:false};
const videoConfigured=()=>{const y=youtube.get(),key=videoRevision+':'+(y.followCurrent&&y.consent);if(videoConfiguredCache.key!==key)videoConfiguredCache={key,value:!!(y.followCurrent&&y.consent)||Object.values(videos.entries()).some(e=>e&&!e.disabled&&typeof e.id==='string')};return videoConfiguredCache.value;};
const snapshot = () => {
  const bluetooth=bluetoothState(),sp=spotify.status(),software=softwareStatus();
  const profileCount=syncProfiles.profiles.length,context=profileCount?syncContext():null;
  const roomMeasurement=roomMeasurementRunning();
  const state = {
    ...runtime.snapshot(),
    screenOff,
    restPhoto:restPhoto.status(),
    roomsReset:bootRooms.notice(),
    unexpectedRestart:restartWatch.notice(),
    powerHistory:{highestWatts:powerHistory.highestWatts??null,highestAt:powerHistory.highestAt??null,drop:powerDrop(powerHistory,host.value.power)},
    build: release,
    automaticDsp:publicAutomaticDsp(),
    tickCheck:tickCheckBrief(),
    localAudio:localAudio.get(),
    sync:{active:syncProfiles.active(context),profiles:profileCount,context:context?.key||null},
    navigation:{buttonWakeId,buttonShutdown},
    controlTarget:music?controlTarget(multiroom.status()):null,
    musicLikes:musicLikeState(music),
    rejoinOffer:roomMeasurement?null:multiroom.status().rejoin?.id||null,
    listening:music?listeningState(multiroom.status()):null,
    outputVolume:outputVolume?.status()||{supported:false},
    preparation:preparation?.status()||null,
    queueResume:queueResume.status(selectionContext(),music,multiroom),
    youtube:youtube.get(),
    bluetooth,
    spotify:{...sp,playback:undefined},
    sources:{active:sp.active?'spotify':bluetooth.active?'bluetooth':music?'music-assistant':standalone?'none':'simulation',switching:sourceSwitch?.pending||null,software},
    remoteControl:{revision:remote.revision,phones:remote.phones.length,pairing:remote.pairing(),pinRequired:remotePinRequired()},
    localControl:{standby:localStandby,level:localVolume.level,lowered:localVolume.active,playbackFault:playbackDiagnostics?.active===true,needed:!!music&&(music.status!=='connected'||playbackDiagnostics?.active===true)&&!bluetooth.active&&!sp.active,recovery:musicRecovery?.status()||{phase:'idle'}},
    // 3.30.9 (owner's Pi, 31 December 2026): a failed PD startup request kept the player stopped while the backend
    // reported a plain connection failure, so no banner showed. Without a connection the player is treated as not visible.
    playerBlocked:music?readPlayerStartupBlock(music.status==='connected'?(music.players||[]).some(p=>p.player_id===multiroom.localId):false):null,
    videoRevision,
    videoConfigured:videoConfigured(),
    hardwareTelemetry: readSensorTelemetry(process.env.DAW_SENSOR_FILE),
    hostTelemetry:host.value,
    activity:{syncCalibration:synchronizationRunning(),roomMeasurement,roomControl:!!sourceSwitch?.pending||multiroom.busy||music?.controlBusy===true||!!(preparation?.busy&&!preparation.handoff),localPlayback:sp.active?sp.playback.playing:standalone||sp.preferred?false:multiroom.localPlayback(),localIndependent:standalone||sp.preferred?true:multiroom.localIndependent(),localSelected:standalone||sp.preferred?true:music?.playerId===multiroom.localId,bluetoothActive:bluetooth.active,spotifyActive:sp.active},
    displaySettings: displayConfiguration,
    preferences:preferences.get(),
    setupStatus:{roomProfile:existsSync(join(stateDirectory,'room-profile.json')),audioConfigured:audioAnalysis.configured},
    // Only where the real reader is installed (the TuneBox itself); the simulator keeps its simulated visualizer.
    audioSuspended:audioAnalysis.suspended===true&&audioAnalysis.configured,
    presenceTelemetry:presence.value,
    onboardingRequired:existsSync(join(stateDirectory,'first-start'))&&!preferences.get().setupCompleted,
  };
  if(sp.active||sp.preferred||standalone){
    const playback=sp.active?{...sp.playback,queue:sp.playback.queue.map(track=>({...track,artwork:spotifyArtwork.register(track.artwork)}))}:{connected:false,playing:false,position:0,observedAt:Date.now(),index:0,queue:[{id:'source-empty',title:'Choose a music source',artist:'Spotify Connect, Bluetooth or Music Assistant',album:'',duration:null}],capabilities:[]};
    return {...state,mode:'standalone',controlTarget:null,playback:outputVolume?.state.supported?{...playback,volume:outputVolume.state.value,muted:outputVolume.state.muted}:playback,musicAssistant:music?.publicStatus()||{connected:false,controlEnabled:false,players:[]},device:{...state.device,verified:false,amplifierEnabled:false}};
  }
  if (music)
    return {
      ...state,
      mode: "music-assistant",
      hardwareMode: "simulation",
      boot: {
        ...liveBootMonitor.update(
          bootReport({
            simulated: false,
            device: state.device,
            inventory,
            music: music.publicStatus(),
            playback: music.playback,
          }),
          runtime.record.bind(runtime),
          Date.now(),
        ),
        settings: runtime.startupSettings,
        radioStatus: runtime.startupSettings.radioEnabled
          ? "blocked-live-adapter"
          : "disabled",
      },
      device: { ...state.device, verified: false, amplifierEnabled: false },
      playback: outputVolume?.state.supported?{...music.playback,volume:outputVolume.state.value,muted:outputVolume.state.muted,capabilities:[...music.playback.capabilities.filter(c=>!c.startsWith('volume_')),'volume_set','volume_mute']}:music.playback,
      musicAssistant: music.publicStatus(),
    };
  return {
    ...state,
    musicAssistant: {
      mode: "simulation",
      connected: false,
      controlEnabled: false,
      players: [],
    },
  };
};
const streamWriter = snapshotWriter();
const remoteWriter=snapshotWriter(),remoteClients=new Set();let lastRemoteView='';
let screenOff=false,screenOffNow=false;
// 3.30.3: an owner phone may turn the screen off at once; the first touch or wake (display awake again) ends it.
const updateScreenOff=(now=Date.now())=>{if(runtime.device.displayAwake!==false)screenOffNow=false;const next=screenOffNow||screenOffDue({display:displayConfiguration,displayAwake:runtime.device.displayAwake,idleMs:now-Math.max(runtime.lastActivity,runtime.restHoldUntil||0),playing:(music?.playback||runtime.playback)?.playing===true||bluetoothState().active||spotify.status().playback.playing});if(next===screenOff)return false;screenOff=next;runtime.record(now,next?'screen-off':'screen-on',runtime.device.mode,next?'Screen preservation: backlight off after inactivity; music unchanged':'Screen preservation ended');return true;};
const publishDisplay=()=>{try{const path='/run/daw-one-display/activity.json';writeFileSync(path+'.tmp',JSON.stringify({awake:runtime.device.displayAwake,screenOff,mode:runtime.device.mode,observedAt:Date.now()})+'\n',{mode:0o660});renameSync(path+'.tmp',path);}catch{}};
const broadcast = () => {
  updateScreenOff();
  publishDisplay();
  const body = `data: ${JSON.stringify(snapshot())}\n\n`;
  for (const client of clients) streamWriter.write(client, body);
  if(remoteClients.size){const view=JSON.stringify(phoneView());if(view!==lastRemoteView){lastRemoteView=view;for(const client of remoteClients)remoteWriter.write(client,`data: ${view}\n\n`);}}
};
music?.on("change",()=>{queueResume.capture(selectionContext(),music,multiroom);if(tickCheck.state==='running'){const p=runtime.snapshot().playback||{},key=p.queue?.[p.index||0]?.id||null;if(key!==tickTrack){if(tickTrack!==null)tickCheck.note('track');tickTrack=key;}}broadcast();});
music?.start();
app.use(requestPolicy);
// The phone remote listener serves the app shell, static assets and a small API allowlist.
app.use((q,r,next)=>{
 if(!q.remote)return next();
 if(q.path.startsWith('/docs'))return r.sendStatus(404);
 if(q.method==='GET'&&(q.path==='/'||q.path==='/index.html'))return r.redirect(302,'/remote.html');
 next();
});
app.use('/api/preferences',express.json({limit:'64kb'}));
app.use(express.json({ limit: "8kb" }));
app.disable('x-powered-by');
app.use((_q,r,next)=>{r.set('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), display-capture=(), fullscreen=()');r.set('Referrer-Policy','same-origin');r.set('X-Content-Type-Options','nosniff');r.set('X-Frame-Options','SAMEORIGIN');if(process.env.NODE_ENV==='production')r.set('Content-Security-Policy',applianceCsp);next();});
let phoneServer=null;
const provisionCommands=['network','wifi-scan','wifi','hotspot-stop'];
app.use('/api',(q,r,next)=>{
 try{
  const mutating=!['GET','HEAD','OPTIONS'].includes(q.method),path=q.path;
  if(mutating&&path!=='/updates/reboot-ready'&&restartBlocksControls(updateRestart(),deploymentCommit()))return r.status(503).json({error:'TuneBox is finishing the update restart. Please wait.'});
  if(path.startsWith('/sources/phone/')){if(!sourcePhone.accepts(q.get('X-TuneBox-Setup')))return r.status(401).json({error:'Scan a fresh Spotify setup code on TuneBox.'});return next();}
  if(q.remote){
   const open=q.method==='GET'&&path==='/remote/session'||q.method==='POST'&&path==='/remote/pair';
   const paired=q.method==='GET'&&(['/remote/state','/remote/events','/remote/search'].includes(path)||/^\/artwork\/[^/]+$/.test(path))||q.method==='POST'&&['/remote/event','/remote/play','/remote/radio','/remote/leave','/remote/invite','/remote/rest-photo','/remote/name','/remote/like','/remote/display','/remote/keep-playing','/remote/queue','/remote/rooms','/remote/look','/remote/crossfade','/remote/ticks'].includes(path)||q.method==='GET'&&['/remote/browse','/remote/crossfade'].includes(path);
   if(!open&&!paired)return r.status(403).json({error:'This remote can only control playback'});
   if(paired&&!remote.phone(q))return r.status(401).json({error:'Scan the remote code shown on TuneBox'});
   return next();
  }
  if(path.startsWith('/remote/')&&!['/remote/pairing','/remote/party','/remote/forget','/remote/role'].includes(path)&&!(q.method==='GET'&&path==='/remote/phones'))return r.status(404).json({error:'Not found'});
  if(q.provisioning){
   const allowed=q.method==='GET'&&['/updates','/network','/security/status'].includes(path)||q.method==='POST'&&(path==='/setup/pair'||path==='/device'&&provisionCommands.includes(q.body?.command));
   if(!allowed)return r.status(403).json({error:'This setup connection only controls Wi-Fi'});
   if(mutating&&path!=='/setup/pair'&&security.session(q)?.role!=='provision')return r.status(423).json({error:'Scan the setup link shown on the TuneBox'});
  }
   const admin=mutating&&(['/remote/pairing','/remote/forget','/remote/role','/rest-photo','/device','/preferences','/music/keep-playing/check','/music/crossfade','/reset','/display','/audio/settings','/video','/video/upload','/video/timing','/video/youtube','/youtube/settings','/boot/settings','/debug','/measurement/profile','/sources/select','/sources/spotify-upload','/sources/spotify-link'].includes(path)||path==='/rooms'&&['group','leave','transfer','join'].includes(q.body?.action)||path==='/event'&&!['play','pause','next','previous','seek','volume','mute','queue-select','queue-remove','queue-move','queue-shuffle','activity','display-timeout'].includes(q.body?.type));
  if(admin&&!(q.provisioning&&path==='/device'&&provisionCommands.includes(q.body?.command)))security.requireAdmin(q);
  next();
 }catch(e){r.status(e.status||423).json({error:e.message});}
});
// Local standby never sends Music Assistant room/queue commands. Older clients retain
// their bounded local-volume API; the outage banner itself no longer offers volume.
app.post('/api/local',async(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before using local controls.'});
 const action=q.body?.action;
 try{
  if(!['pause','resume','quieter','louder','restore'].includes(action)||Object.keys(q.body).length!==1)throw Error('Choose pause, resume, quieter, louder or restore');
  const away=!!music&&(music.status!=='connected'||playbackDiagnostics?.active===true);
  if(['pause','quieter','louder'].includes(action)&&!away)throw Error('Music Assistant is connected: use the normal controls.');
  if(action==='pause')await musicRecovery.pause();
  else if(action==='resume'){if(musicRecovery.pending)throw Error('Wait for the local pause to finish.');const state=await manage({command:'local-standby',args:{enabled:false}});rememberLocalStandby(state.muted);if(!state.muted)await ensureAudible();playbackDiagnostics?.acknowledge();musicRecovery.update();}
  else{const state=await manage({command:'local-volume',args:{step:action==='quieter'?-1:action==='louder'?1:0}});localVolume={level:Number.isInteger(state.level)?state.level:100,active:state.active===true};}
  broadcast();r.set('Cache-Control','no-store').json(snapshot());
 }catch(e){r.status(409).json({error:e.message});}
});
app.post('/api/button',async(q,r)=>{
 let acquired=false;
 try{let token;try{token=readFileSync(process.env.DAW_BUTTON_TOKEN_FILE||'/run/daw-one-button/token','utf8').trim();}catch{return r.sendStatus(403);}const given=q.get('X-TuneBox-Button')||'';if(!/^[a-f0-9]{64}$/.test(token)||Buffer.byteLength(token)!==Buffer.byteLength(given)||!timingSafeEqual(Buffer.from(token),Buffer.from(given)))return r.sendStatus(403);
 if(!q.body||typeof q.body!=='object'||Array.isArray(q.body)||Object.keys(q.body).length!==1||!['short','long'].includes(q.body.type))return r.status(400).json({error:'Unsupported button event'});
 if(buttonBusy)return r.status(409).json({error:'Wait for the previous button action'});
 buttonBusy=true;acquired=true;
 const action=physicalButtonAction(q.body.type,preferences.get(),runtime.device.displayAwake);
 if(action==='power-off'){if(buttonShutdown)return r.json({queued:true});const result=await prepareDeviceOperation({command:'power-off',args:{confirmed:true}});buttonShutdown={id:randomUUID(),simulated:result.simulated===true};broadcast();return r.json({queued:true});}
 if(action==='none')return r.json({ok:true});
 if(action==='wake'){
  if(localStandby){const state=await manage({command:'local-standby',args:{enabled:false}});rememberLocalStandby(state.muted);if(!state.muted)await ensureAudible();}
  runtime.dispatch({type:'activity'});buttonWakeId=randomUUID();
 }else if(action==='local-standby'){const state=await manage({command:'local-standby',args:{enabled:true}});rememberLocalStandby(state.muted);runtime.device={...runtime.device,displayAwake:!localStandby};}else runtime.dispatch({type:'display-timeout'});
 broadcast();r.json({ok:true,standby:localStandby});}catch(e){r.status(409).json({error:e.message});}finally{if(acquired)buttonBusy=false;}
});
app.get('/api/security/status',(q,r)=>r.set('Cache-Control','no-store').json(security.status(q)));
app.post('/api/security/:action',(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload before changing security settings'});
 try{const action=q.params.action;let value;if(action==='unlock')value=security.unlock(q.body.pin,q,r);else if(action==='set-pin')value=security.setPin(q.body.pin,q.body.confirmation,q,r);else if(action==='lock'){security.lock(q,r);value=security.status(q);}else if(action==='disable'){security.requireAdmin(q);security.clear(q,r);value=security.status(q);}else throw Error('Unknown security action');r.set('Cache-Control','no-store').json(value);}catch(e){r.status(e.status||400).json({error:e.message});}
});
// Dismissing onboarding changes presentation only; it must not trap a locked user.
// A provision-only phone session cannot reach this route (see the API whitelist).
app.post('/api/setup/defer',(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload setup before continuing'});
 if(!q.body||Array.isArray(q.body)||Object.keys(q.body).length)return r.status(400).json({error:'Unexpected setup argument'});
 const current=preferences.get();if(!current.setupDeferred)preferences.save(current.revision,{setupDeferred:true});
 broadcast();r.json({deferred:true});
});
app.post('/api/setup/pair',(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload setup'});try{r.json(security.pair(q.body.token,r));}catch(e){r.status(403).json({error:e.message});}});
function applyPreferences(value){if(value.audioEnabled!==audioAnalysis.enabled)audioAnalysis.setEnabled(value.audioEnabled);if(music)music.setVolumeLimit(savedVolumeLimit(value,music.defaultVolumeLimit));syncSourceMusic();displayConfiguration=value.display;runtime.displayTimeoutMs=value.display.timeoutSeconds===0?Infinity:value.display.timeoutSeconds*1000;broadcast();}
app.get('/api/preferences',(_q,r)=>r.set('Cache-Control','no-store').json(preferences.get()));
// Crossfade: Music Assistant's player setting (older versions) or, in current versions, its global queue setting
// (applies to all players). Offered only when MA reports it; when it does not, the reason is returned instead.
async function readCrossfade(){
 const id=music.config.playerId,player=crossfadeState(await music.transport.playerConfig(id));
 if(player.supported)return {state:{...player,scope:'player'},save:values=>music.transport.savePlayerConfig(id,values)};
 // Called directly: server/ma-transport.js is a host file, and changing it would force full system maintenance.
 let queue={supported:false};try{queue=crossfadeState(await music.transport.command('config/core/get',{domain:'player_queues'}));}catch{}
 if(queue.supported)return {state:queue,save:values=>music.transport.command('config/core/save',{domain:'player_queues',values})};
 return {state:{supported:false,reason:'not-reported'},save:null};
}
app.get('/api/music/crossfade',async(_q,r)=>{try{if(!music||music.status!=='connected'||!music.config.playerId)return r.json({supported:false,reason:'not-connected'});r.set('Cache-Control','no-store').json((await readCrossfade()).state);}catch{r.json({supported:false,reason:'unavailable'});}});
app.post('/api/music/crossfade',async(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before changing crossfade.'});try{if(!music||music.status!=='connected'||!music.config.controlEnabled)throw Error('Connect Music Assistant with control enabled first.');if(!q.body||Object.keys(q.body).some(k=>!['enabled','seconds','mode'].includes(k)))throw Error('Invalid crossfade request');const current=await readCrossfade();await current.save(crossfadeValues(current.state,q.body));r.json((await readCrossfade()).state);}catch(e){r.status(409).json({error:String(e.message).slice(0,160)});}});
app.post('/api/music/keep-playing/check',async(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before checking.'});try{r.set('Cache-Control','no-store').json(music?await music.checkKeepPlaying():{ok:false,reason:'no-music'});}catch{r.status(502).json({ok:false,reason:'check-failed'});}});
app.post('/api/preferences',(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload before saving settings'});
 try{if(Object.keys(q.body||{}).some(k=>!['revision','patch'].includes(k)))throw Error('Invalid settings request');if(q.body.patch?.audioEnabled===true&&!audioAnalysis.configured)throw Error('Install the PCM reader before enabling measurement');const value=preferences.save(q.body.revision,q.body.patch);applyPreferences(value);r.json({settings:value,snapshot:snapshot()});}catch(e){r.status(e.status||400).json({error:e.message});}
});
const simulatedManager=process.env.NODE_ENV!=="production"&&config.mode==="simulation"&&!process.env.DAW_MANAGER_SOCKET?simulatedDevice({snapshot,directory:process.env.DAW_STATE_DIR||".tunebox-state",onEvent:phase=>runtime.record(Date.now(),"software-update",runtime.device.mode,"Simulated update: "+phase)}):null;
const manage=async request=>{tickCheck.note('manager',request?.command);const value=await(simulatedManager?simulatedManager.request(request):deviceRequest(request));if(outputVolume&&['bluetooth-start','bluetooth-stop'].includes(request.command))await outputVolume.refresh();return value;};
outputVolume=new OutputVolume({manage,music,localId:audioAnalysis.playerId||null,directory:stateDirectory,onChange:()=>broadcast()});
// One read at startup; later actions confirm their own readback. No meter-rate ALSA polling.
void outputVolume.refresh();
// 3.28.9: automatic sound only cuts bands, so make up its estimated level drop on the local amplifier (owner's choice,
// capped at the saved ceiling). One small status-file read every 3 s; nothing is written while an install is running.
let compensating=false;
// 3.29.2: a manual sound (Warm, Soft, bass/treble) also only cuts; its drop comes from the EQ the amplifier reported
// after the last change (one read at startup, then the readback that every DSP change returns; no polling).
let manualSoundDrop=0;
const learnManualSound=value=>{if(Array.isArray(value?.controls)&&value.supported!==false)manualSoundDrop=curveLevelDrop(value.controls);};
setTimeout(()=>{if(!installDim.active)manage({command:'dsp'}).then(learnManualSound).catch(()=>{});},5000).unref?.();
setInterval(async()=>{
 if(compensating)return;
 compensating=true;
 try{
  // 3.28.10: never move the amplifier during a room or sync measurement; the sweep needs one fixed level.
  if(preparation?.busy||installDim.active||roomMeasurementRunning()||synchronizationRunning())return;
  const dsp=publicAutomaticDsp(),on=dsp.settings?.enabled===true&&typeof dsp.activeProfile==='string'&&!dsp.error&&!dsp.recoveryRequired;
  const db=on?voicingLevelDrop(dsp.activeProfile,dsp.settings.strength)??0:manualSoundDrop;
  if(await outputVolume.compensate(db,{limit:savedVolumeLimit(preferences.get(),music?.config.volumeLimit??40),muteLevel:preferences.get().prefs.muteVolume}))broadcast();
 }catch{}finally{compensating=false;}
},3000).unref?.();
app.post('/api/output/setup',async(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before configuring local volume'});
 try{security.requireAdmin(q);assertDeviceAvailable();if(q.body?.confirmed!==true||Object.keys(q.body).length!==1)throw Error('Confirm configuring local volume');await outputVolume.configureMusic();broadcast();r.set('Cache-Control','no-store').json(snapshot());}
 catch(e){r.status(e.status||409).json({error:e.message,snapshot:snapshot()});}
});
// 3.21.2: the amplifier never stays silent by accident (channel gains at their minimum without a pause).
const ampGuard=new AmpLevelGuard({directory:stateDirectory,manage,blocked:()=>bluetoothState().active||spotify.status().active||spotify.status().preferred||synchronizationRunning()||roomMeasurementRunning()||manualUpdate?.busy===true,log:m=>console.log(m)});
const ensureAudible=()=>ampGuard.ensure({paused:localStandby,lowered:localVolume.active===true}).then(result=>{if(result.startsWith('restored'))broadcast();return result;}).catch(()=>'failed');
const systemReport=()=>({schema:1,generatedAt:new Date().toISOString(),build:release,host:host.value,sensors:readSensorTelemetry(process.env.DAW_SENSOR_FILE),presence:presence.value,health:{backend:'ok',musicAssistant:music?.publicStatus().status||'simulation',hardware:'unverified'},settings:{display:preferences.get().display,dashboard:preferences.get().dashboard,language:preferences.get().language},history:runtime.log.slice(-100).map(e=>({at:e.at,type:e.type,state:e.state,simulated:e.simulated})),debug:debug.status()});
app.get('/api/system',(_q,r)=>r.set('Cache-Control','no-store').json(systemReport()));
app.get('/api/debug',(q,r)=>{try{security.requireAdmin(q);r.set('Cache-Control','no-store').json(debug.status());}catch(e){r.status(e.status||423).json({error:e.message});}});
app.post('/api/debug',(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload before changing debug capture'});try{if(Object.keys(q.body).some(k=>!['enabled','clear'].includes(k)))throw Error('Invalid debug action');if(q.body.clear===true)debug.clear();if(q.body.enabled!==undefined)debug.set(q.body.enabled);r.json(debug.status());}catch(e){r.status(400).json({error:e.message});}});
app.get('/api/debug/download',(q,r)=>{try{security.requireAdmin(q);r.set({'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="tunebox-debug.json"'}).send(JSON.stringify({...systemReport(),events:debug.read()},null,2)+'\n');}catch(e){r.status(e.status||423).json({error:e.message});}});
// 3.30.9: tick check. Start and stop need Settings unlocked; marking a tick only needs this screen.
app.get('/api/diagnostics/ticks',(q,r)=>{try{security.requireAdmin(q);r.set('Cache-Control','no-store').json(tickCheck.status());}catch(e){r.status(e.status||423).json({error:e.message});}});
app.post('/api/diagnostics/ticks',(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before the tick check'});
 try{const b=q.body||{};if(!['start','mark','stop','cancel'].includes(b.action)||Object.keys(b).some(k=>!['action','seconds'].includes(k))||b.seconds!==undefined&&b.action!=='start')throw Error('Choose start, mark, stop or cancel');
  if(b.action!=='mark')security.requireAdmin(q);
  const value=b.action==='start'?tickCheck.start(b.seconds??undefined):b.action==='mark'?tickCheck.mark():b.action==='stop'?tickCheck.stop():tickCheck.cancel();
  debug.record('diagnostics','ticks-'+b.action,{accepted:true});r.set('Cache-Control','no-store').json(value);}
 catch(e){r.status(e.status||409).json({error:e.message,state:tickCheck.status()});}
});
app.get('/api/measurement/profile',(q,r)=>{try{security.requireAdmin(q);let value=roomDefaults();try{value=roomProfile(JSON.parse(readFileSync(join(stateDirectory,'room-profile.json'),'utf8')));}catch{}r.set('Cache-Control','no-store').json(value);}catch(e){r.status(e.status||423).json({error:e.message});}});
app.post('/api/measurement/profile',(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload before saving the room profile'});try{const value=roomProfile(q.body),p=join(stateDirectory,'room-profile.json');writeFileSync(p+'.tmp',JSON.stringify(value)+'\n',{mode:0o600});renameSync(p+'.tmp',p);r.json(value);}catch(e){r.status(400).json({error:e.message});}});
app.get('/api/measurement/genres',async(q,r)=>{try{security.requireAdmin(q);if(!music||music.status!=='connected')throw Error('Connect Music Assistant to import favorite genres');const value=await music.transport.command('music/tracks/library_items',{favorite:true,limit:50,offset:0}),rows=Array.isArray(value)?value:value?.items;if(!Array.isArray(rows))throw Error('Genre metadata is unavailable');const count=new Map();for(const row of rows.slice(0,50)){const genres=row.metadata?.genres||row.genres||[];if(Array.isArray(genres))for(const genre of genres){if(typeof genre==='string'&&genre.length<=50&&!/[\x00-\x1f]/.test(genre))count.set(genre,(count.get(genre)||0)+1);}}r.set('Cache-Control','no-store').json({genres:[...count].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([g])=>g),source:'Metadata from up to 50 Music Assistant favorite tracks',sampled:rows.length});}catch(e){r.status(e.status||409).json({error:e.message});}});
app.get('/api/measurement/result',async(q,r)=>{try{security.requireAdmin(q);const value=await manage({command:'measurement-status'});if(!value.result)return r.status(404).json({error:'No microphone measurement is available'});r.set({'Cache-Control':'no-store','Content-Type':'application/json','Content-Disposition':'attachment; filename="tunebox-room-measurement.json"'}).send(JSON.stringify(value.result,null,2)+'\n');}catch(e){r.status(e.status||409).json({error:e.message});}});
let networkCache=null,networkRead=null;
app.get("/api/network",async(_q,r)=>{
  r.set("Cache-Control","no-store");
  if(!networkCache||Date.now()-networkCache.observedAt>30000){
    networkRead ||= (async()=>{
      try {const value=await manage({command:"network",args:{}});networkCache={...value,observedAt:Date.now()};}
      catch {networkCache={supported:false,connected:null,signal:null,observedAt:Date.now()};}
    })().finally(()=>{networkRead=null;});
    await networkRead;
  }
  r.json(networkCache);
});
async function readUpdates(){
 let manager;try{manager=await manage({command:"status"});}catch{manager={managed:false,simulated:false,configured:false};}
 let status=simulatedManager?simulatedManager.status():updateStatus();
 if(!simulatedManager)try{const raw=readFileSync('/var/lib/daw-one-update-status/status.json','utf8');if(raw.length<=4096)status={...status,...updateElapsed(JSON.parse(raw))};}catch{}
 // 3.26.1: after an install and restart the updater's last record can still name the release that is now running
 // (owner, 2 December 2026: "update beschikbaar" popped up for the update just installed). Never offer the running build.
 const running=deploymentCommit();
 if(status.available&&(status.available.release===release.id||running&&status.available.commit===running))status={...status,available:null,...(status.status==='available'?{status:'up-to-date'}:{})};
 return {...status,current:status.current?.release?status.current:{release:release.id,commit:deploymentCommit()},manager,controlToken};
}
// 3.25: the screen dims to its lowest level while the updater works, and the owner's brightness comes back after.
const installDim=new InstallDim({directory:stateDirectory,preferences,onChange:()=>{try{applyPreferences(preferences.get());}catch{}broadcast();}});
setInterval(()=>{if(preparation?.busy)return;try{const status=simulatedManager?simulatedManager.status():updateStatus();installDim.update(status?.status);}catch{}},2000).unref?.();
preparation=new DevicePreparation({changed:()=>broadcast()});
const prepareAudio=()=>preparation.stage('audio',async()=>{if(spotify.status().active){await manage({command:'spotify-stop',args:{confirmed:true,preserve:true,boot:true}});spotify.refresh();return true;}return prepareLocalPlayback({music,multiroom,bluetooth:bluetoothState,manage,runtime});});
const prepareInstall=async()=>{if(preparation.value?.action==='install')installDim.hold();await preparation.stage('queue',async()=>queueResume.capture(selectionContext(),music,multiroom,{force:true}));await preparation.dim(()=>preparation.value?.action==='install'&&!simulatedManager?waitForDim({read:()=>{const v=JSON.parse(readFileSync('/run/daw-one-display/status.json','utf8'));return Date.now()-v.observedAt<5000?v:null;}}):undefined);};
const manualUpdate=new ManualUpdate({snapshot:()=>{const state=snapshot();return {...state,activity:{...state.activity,roomControl:multiroom.busy||music?.controlBusy===true}};},status:readUpdates,manage,music,multiroom,preparePlayback:prepareAudio,beforeInstall:prepareInstall,pauseSimulation:()=>{runtime.dispatch({type:'pause'});broadcast();}});
function assertDeviceAvailable(){manualUpdate.assertAvailable();preparation.assertAvailable();if(softwareStatus().busy)throw Error('Source software setup is running. Please wait.');}
async function prepareDeviceOperation(request){
 if(request.command==='install')return preparation.run('install',()=>manualUpdate.install(request));
 validateRequest(request);
 if(!['reboot','power-off'].includes(request.command))throw Error('Unsupported device preparation');
 return preparation.run(request.command,async()=>{
  const updates=await readUpdates();
  if(['checking','downloading','verifying','preparing','installing','restarting','checking-health','rolling-back'].includes(updates.status))throw Error('Wait for the software update to finish.');
  if(updates.manager?.powerOffQueued)throw Error('A power action is already queued.');
  if(request.command==='power-off'&&!updates.manager?.powerOffSupported||request.command==='reboot'&&!updates.manager?.rebootSupported)throw Error('The installed device manager does not support this power action.');
  // 3.30.9 (owner, 31 December 2026): restart and power off never stop at the pause or dim step, nor on a missing
  // Music Assistant or local standby. The device manager still refuses a restart while TuneBox audibly plays.
  try{await prepareAudio();}catch(e){console.warn(`${request.command}: playback preparation failed, continuing: ${String(e?.message||e).slice(0,160)}`);}
  try{await prepareInstall();}catch(e){console.warn(`${request.command}: screen preparation failed, continuing: ${String(e?.message||e).slice(0,160)}`);}
  return manage(request);
 });
}
musicRecovery=new MusicRecovery({
 context:()=>({configured:!!music&&!!localPlayerId,status:music?.status,failed:!!music?.error,playbackFailed:playbackDiagnostics?.active===true,standby:localStandby,automatic:localStandby&&localPauseStore.automatic===true,blocked:bluetoothState().active||spotify.status().active||spotify.status().preferred||synchronizationRunning()||roomMeasurementRunning()||manualUpdate.busy||['shutting-down','updating','fault'].includes(runtime.device.mode)}),
 pause:async({automatic=false}={})=>{const value=await manage({command:'local-standby',args:{enabled:true}});if(value.muted!==true)throw Error('Local pause was not confirmed');rememberLocalStandby(true,{automatic});},
 // 3.21.1: undo a pause TuneBox made by itself once Music Assistant is back.
 resume:async()=>{const value=await manage({command:'local-standby',args:{enabled:false}});rememberLocalStandby(value.muted===true);if(value.muted===true)throw Error('Local resume was not confirmed');console.log('Local pause lifted automatically: Music Assistant is back.');playbackDiagnostics?.acknowledge?.();await ensureAudible();},
 onChange:broadcast,
});
playbackDiagnostics=new PlaybackDiagnostics({context:()=>({localPlaying:!!music&&music.status==='connected'&&multiroom.localPlayback()&&!bluetoothState().active&&!spotify.status().active,blocked:synchronizationRunning()||roomMeasurementRunning()||manualUpdate.busy||['shutting-down','updating','fault'].includes(runtime.device.mode)}),onFault:()=>{musicRecovery.update();broadcast();}});
app.post('/api/updates/reboot-ready',(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before confirming restart.'});
 const job=updateRestart(),body=q.body;if(!job||job.phase!=='await-screen'||!body||Object.keys(body).some(k=>!['commit','release'].includes(k))||body.commit!==job.commit||body.release!==job.release||deploymentCommit()!==job.commit||release.id!==job.release)return r.status(409).json({error:'This restart does not match the running update.'});
 try{const path='/run/daw-one-display/reboot-ready.json';writeFileSync(path+'.tmp',JSON.stringify({commit:job.commit,release:job.release})+'\n',{mode:0o660});renameSync(path+'.tmp',path);r.json({ready:true});}catch{r.status(503).json({error:'Restart readiness could not be saved.'});}
});
app.get('/api/playback/diagnostics',(q,r)=>{r.set('Cache-Control','no-store').json(playbackDiagnostics.sample(true));});
music?.on('change',()=>musicRecovery.update());
const playerHeal=music?new PlayerHeal({music,manage,blocked:()=>!!readPlayerStartupBlock(false),log:m=>console.log(m)}):null;
music?.on('change',()=>playerHeal.update());
void restoreAfterBoot({store:localPauseStore,manage,paused:()=>localStandby,log:m=>console.log(m)}).then(done=>{if(done){localVolume={level:100,active:false};broadcast();}})
 // 3.21.2: after any start, check once that the amplifier is not left silent (ALSA restores gains stored at shutdown),
 // then keep remembering a healthy level every ten minutes.
 .finally(()=>{setTimeout(()=>{void ensureAudible();},15000).unref?.();setInterval(()=>{if(!localStandby&&!localVolume.active)void ampGuard.remember();},600000).unref?.();});
app.post('/api/music/reconnect',async(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before testing the connection.'});
 if(!q.body||Array.isArray(q.body)||Object.keys(q.body).length)return r.status(400).json({error:'Unexpected connection test argument.'});
 if(!music)return r.status(409).json({error:'Connect Music Assistant in Settings first.'});
 try{assertDeviceAvailable();const connected=await music.reconnect();broadcast();r.set('Cache-Control','no-store').status(connected?200:503).json({snapshot:snapshot(),...(!connected?{error:'Music Assistant is still unavailable. Check its server and network connection.'}:{})});}
 catch{r.status(409).json({error:'The connection could not be tested. Try again.'});}
});
const automaticSound=new AutomaticSound({context:()=>{const status=publicAutomaticDsp();return {enabled:status.settings?.enabled===true,settings:status.settings,connected:music?.status==='connected',localSelected:localAudio.get().ready===true,playing:localAudio.get().playing===true,bluetooth:bluetoothState().active||spotify.status().active||spotify.status().preferred,trackKey:localAudio.get().trackKey};},perform:()=>manage({command:'dsp-auto-update',args:{}}),onChange:broadcast});
music?.on('change',()=>{localAudio.refresh(publicAutomaticDsp().settings?.enabled===true);automaticSound.schedule();});
app.get('/api/sync/context',(_q,r)=>r.set('Cache-Control','no-store').json(syncContext()));
app.get('/api/sync/clock',(_q,r)=>{const a=audioAnalysis.get({watch:true,selectedId:music?.playerId});r.set('Cache-Control','no-store').json({now:Number(process.hrtime.bigint())/1e6,capturedAt:a.measurement?.capturedMonotonicMs??null,windowMs:a.measurement?.windowMs??null});});
app.get('/api/sync/profiles',(q,r)=>{try{security.requireAdmin(q);r.set('Cache-Control','no-store').json({profiles:syncProfiles.list(),context:syncContext()});}catch(e){r.status(e.status||409).json({error:e.message});}});
app.post('/api/sync/profiles',async(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload before saving synchronization'});
 try{security.requireAdmin(q);if(q.body.action==='adjust'){if(q.body.confirmed!==true||Object.keys(q.body).some(k=>!['action','confirmed','contextKey','fineMs','useVideo'].includes(k))||q.body.contextKey!==syncContext().key)throw Error('Confirm the current output timing');const profile=syncProfiles.adjust(syncContext(),{fineMs:q.body.fineMs,useVideo:q.body.useVideo});broadcast();return r.set('Cache-Control','no-store').json({saved:true,profile,snapshot:snapshot()});}if(q.body.confirmed!==true||Object.keys(q.body).some(k=>!['confirmed','resultId','useVideo','fineMs'].includes(k)))throw Error('Confirm the measured synchronization result');
  const current=await manage({command:'sync-status'});if(current.running||current.phase!=='complete'||current.result?.id!==q.body.resultId)throw Error('Complete a fresh synchronization measurement first');
  const profile=syncProfiles.save(current.result,syncContext(),{useVideo:q.body.useVideo??false,fineMs:q.body.fineMs??0});
  const p=preferences.get();applyPreferences(preferences.save(p.revision,{prefs:{...p.prefs,syncAutomatic:true}}));r.set('Cache-Control','no-store').json({saved:true,profile,snapshot:snapshot()});
 }catch(e){r.status(e.status||409).json({error:e.message});}
});
app.get("/api/updates",async(_q,r)=>{
 r.set("Cache-Control","no-store").json(await readUpdates());
});
app.post("/api/device",async(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:"Reload TuneBox before changing device settings"});
 try{if(['output-level','output-start','output-volume'].includes(q.body.command))throw Error('Use the main local volume control');if(q.body.command!=='install')assertDeviceAvailable();let value;
   if(['install','reboot','power-off'].includes(q.body.command))value=await prepareDeviceOperation(q.body);
   else if(q.body.command==='measurement-start'&&q.body.args?.stopOthers===true){
    // Confirmed in the sweep dialog: stop interfering audio on this TuneBox first.
    const {stopOthers,...args}=q.body.args;
    const before=multiroom.status().rooms.find(p=>p.isLocal)?.parentId||null;
    const stopped=await prepareMeasurement({bluetooth:bluetoothState,syncRunning:synchronizationRunning,manage,music,multiroom,runtime});
    // 3.28.10: offer the group this TuneBox left once the measurement is over (never rejoined automatically).
    if(stopped.includes('group')&&before)multiroom.offerRejoin(before);
    if(stopped.length){localAudio.refresh(publicAutomaticDsp().settings?.enabled===true);broadcast();}
    value={...await manage({command:'measurement-start',args}),stopped};
   }else if(q.body.command==='power-discover-20v'&&q.body.args?.stopOthers===true){
    // Owner 20 Nov 2026: tapping power setup pauses this TuneBox (and leaves its group) itself; the contract only changes while silent.
    const stopped=await prepareMeasurement({bluetooth:bluetoothState,syncRunning:synchronizationRunning,manage,music,multiroom,runtime,purpose:'power',hardwareIdle:localOutputIdle});
    if(stopped.length){localAudio.refresh(publicAutomaticDsp().settings?.enabled===true);broadcast();await new Promise(r=>setTimeout(r,stopped.includes('playback')?800:0));}
    value={...await manage({command:'power-discover-20v',args:{}}),stopped};
   }else if(['spotify-start','bluetooth-start'].includes(q.body.command)){if(q.body.args?.confirmed!==true)throw Error('Confirm switching the local audio source.');await sourceSwitch.select(q.body.command==='spotify-start'?'spotify':'bluetooth');value={selected:true};}
   else value=await manage(q.body);spotify.refresh();syncSourceMusic();if(q.body.command==='hotspot-start'){
   if(!value.simulated&&!phoneServer){phoneServer=createServer((request,response)=>{request.provisioning=true;app(request,response);});await new Promise((resolve,reject)=>{phoneServer.once('error',reject);phoneServer.listen(3003,'10.42.0.1',resolve);});}
   value.pairingToken=security.createPair();value.setupUrl=(value.url||'http://10.42.0.1:3003/?setup=phone')+'#pair='+value.pairingToken;
  }musicRecovery.update();if(['dsp-set','dsp-initialize'].includes(q.body.command))learnManualSound(value);if(['bluetooth-start','bluetooth-stop','dsp-auto-config'].includes(q.body.command)){localAudio.refresh(publicAutomaticDsp().settings?.enabled===true);automaticSound.schedule();}if(['wifi','hotspot-stop'].includes(q.body.command)){networkCache=null;if(phoneServer){phoneServer.close();phoneServer=null;}}
  r.set('Cache-Control','no-store').json(value);
  debug.record('device',q.body.command||'unknown',{accepted:true});
 }catch(error){debug.record('device','rejected');if(q.body.command==='hotspot-start'&&phoneServer){phoneServer.close();phoneServer=null;await manage({command:'hotspot-stop',args:{}}).catch(()=>{});}r.status(409).json({error:String(error.message).slice(0,180),...(error.code==='update-group-confirmation'?{code:error.code,rooms:error.rooms,roomsRevision:error.roomsRevision}:{})});}
});
app.post('/api/device/ready',(q,r)=>{
 if(!validDeviceRequest(q))return r.sendStatus(403);
 if(!q.body||typeof q.body.id!=='string'||Object.keys(q.body).length!==1)return r.sendStatus(400);
 const ok=preparation.acknowledge(q.body.id);r.status(ok?200:409).json({ok});
});
app.post('/api/queue/resume',async(q,r)=>{
 if(!validDeviceRequest(q))return r.sendStatus(403);
 try{if(!q.body||Object.keys(q.body).length!==1||typeof q.body.mediaKey!=='string')throw Error('Choose the saved TuneBox queue.');await musicControl(()=>queueResume.resume(selectionContext(),music,multiroom,q.body.mediaKey));broadcast();r.json({snapshot:snapshot()});}
 catch(e){r.status(409).json({error:e.message});}
});
function syncSourceMusic(){music?.wantKeepPlaying?.(!sourceSwitch?.pending&&!spotify.status().active&&!spotify.status().preferred&&!bluetoothState().active&&preferences.get().prefs?.keepPlaying!==false);}
sourceSwitch=new SourceSwitch({context:()=>({spotifyActive:spotify.status().active,spotifyPreferred:spotify.status().preferred,bluetoothActive:bluetoothState().active,musicConfigured:!!music,independent:multiroom.localIndependent()===true,localPlaying:multiroom.localPlayback()===true,blocked:synchronizationRunning()||roomMeasurementRunning()||preparation?.busy||softwareStatus().busy}),manage:async request=>{const value=await manage(request);spotify.refresh();syncSourceMusic();await outputVolume.refresh();return value;},probeMusic:async()=>{if(!music||spotify.status().active||spotify.status().preferred||bluetoothState().active)return;try{await music.refresh();return music.status==='connected';}catch{return false;}},pauseLocal:()=>music.transport.control(multiroom.localId,'pause'),onChange:()=>{syncSourceMusic();broadcast();}});
app.post('/api/sources/select',async(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before changing source.'});
 try{assertDeviceAvailable();if(q.body?.confirmed!==true||Object.keys(q.body).some(k=>!['source','confirmed'].includes(k)))throw Error('Confirm switching the local audio source.');await sourceSwitch.select(q.body.source);r.json(snapshot());}catch(e){r.status(409).json({error:e.message});}
});
let spotifyUploadBusy=false;const spotifyUploadDirectory=process.env.DAW_SOURCE_UPLOAD_DIR||'/run/daw-one-source-upload';
async function uploadSpotify(q,r){
 if(!validDeviceRequest(q)&&!sourcePhone.accepts(q.get('X-TuneBox-Setup')))return r.status(403).json({error:'Reload TuneBox before uploading source software.'});
 if(spotifyUploadBusy||softwareStatus().busy||spotify.status().active)return r.status(409).json({error:'Finish the current source or software operation first.'});
 if(Number(q.get('content-length'))>134217728)return r.status(413).json({error:'Spotify archive exceeds 64 MiB.'});
 spotifyUploadBusy=true;
 try{r.json(await saveSpotifyArchive(q,spotifyUploadDirectory));}catch(e){r.status(400).json({error:/64 MiB|empty|Soloist/.test(e.message)?e.message:'Spotify upload failed. Choose the ARM64 Linux archive from Spotify.'});}finally{spotifyUploadBusy=false;}
}
app.post('/api/sources/spotify-upload',uploadSpotify);
app.post('/api/sources/spotify-link',async(q,r)=>{if(!validDeviceRequest(q))return r.sendStatus(403);try{await startRemoteServer();const address=process.env.DAW_REMOTE_ADDRESS||remoteAddress();if(!address)throw Error('No network');r.json(sourcePhone.issue('http://'+address+':'+remotePort));clearTimeout(sourcePhoneExpiry);sourcePhoneExpiry=setTimeout(stopRemoteServerWhenUnused,900100);sourcePhoneExpiry.unref?.();}catch{r.status(409).json({error:'Phone setup could not start. Check the local network.'});}});
app.get('/api/sources/phone/status',async(q,r)=>{try{r.set('Cache-Control','no-store').json(await manage({command:'spotify-status'}));}catch{r.status(409).json({error:'Device setup is unavailable. Try again.'});}});
app.post('/api/sources/phone/upload',uploadSpotify);
// 3.30.2: TuneBox fetches Spotify's official ARM64 build itself, so the phone only supplies the key.
app.post('/api/sources/phone/fetch',async(q,r)=>{
 if(spotifyUploadBusy||softwareStatus().busy||spotify.status().active)return r.status(409).json({error:'Finish the current source or software operation first.'});
 spotifyUploadBusy=true;
 try{r.json(await fetchSpotifyArchive(spotifyUploadDirectory));}catch(e){r.status(502).json({error:/64 MiB|empty|Soloist|available/.test(e.message)?e.message:'TuneBox could not download Spotify. Check the internet connection, or choose the downloaded file.'});}finally{spotifyUploadBusy=false;}
});
for(const [action,command] of [['configure','spotify-configure'],['install','spotify-import']])app.post('/api/sources/phone/'+action,async(q,r)=>{try{assertDeviceAvailable();const request=validateRequest({command,args:q.body});r.json(await manage(request));}catch(e){r.status(409).json({error:e.message});}});
spotify.start();syncSourceMusic();
app.get('/api/bluetooth',(_q,r)=>r.set('Cache-Control','no-store').json(bluetoothState()));
function audioSnapshot(watch=false,spectrum=true,light=false){
 if(spotify.status().active||bluetoothState().active)return {enabled:false,configured:audioAnalysis.configured,status:'source-unavailable',source:spotify.status().active?'spotify':'bluetooth',simulated:false,measurement:null};
 const value=audioAnalysis.get({watch,spectrum,light,awake:!screenOff&&(runtime.device.displayAwake||['vu','bars','spectrum'].includes(preferences.get().prefs.screen.mode))&&runtime.device.mode!=="shutdown",selectedId:music?.publicStatus().playerId});
 return value.configured&&value.enabled?{...value,streamUrl:'/api/audio/events'}:value;
}
const audioFrames=new AudioFrames({read:()=>audioSnapshot()});
app.get('/api/audio/events',(q,r)=>audioFrames.add(q,r));
app.get('/api/audio',(q,r)=>r.set('Cache-Control','no-store').json(audioSnapshot(q.query.watch==='1',q.query.spectrum!=='0',q.query.light==='1')));
app.post("/api/audio/settings",(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:"Reload TuneBox before changing measurement settings"});
 try{if(!q.body||Object.keys(q.body).length!==1||!Object.hasOwn(q.body,"enabled"))throw Error("Only enabled can be changed");if(audioAnalysis.suspended&&q.body.enabled===true)return r.status(409).json({error:"Audio analysis is paused for stability in this version."});audioAnalysis.setEnabled(q.body.enabled);preferences.save(preferences.get().revision,{audioEnabled:q.body.enabled});r.json(audioAnalysis.get());}catch(error){r.status(400).json({error:error.message});}
});
app.get('/api/power',(_q,r)=>r.set('Cache-Control','no-store').json({power:host.value.power||null}));
app.get("/api/health", (_q, r) =>
  r.json({
    ok: true,
    deploymentCommit: deploymentCommit(),
    build: release,
    mode: config.mode,
    hardware: "unverified",
    device: runtime.device.mode,
    musicAssistant: music?.publicStatus().status || "mock",
  }),
);
app.get('/api/display', (_q,r) => {
  let backlight = { supported:false };
  try {
    const raw = readFileSync('/run/daw-one-display/status.json','utf8');
    if (raw.length <= 4096) {
      const value = JSON.parse(raw);
      if (Number.isFinite(value.observedAt) && Date.now()-value.observedAt < 5000) backlight = value;
    }
  } catch {}
  r.set('Cache-Control','no-store').json({ settings:displayConfiguration, backlight });
});
const currentVideoTrack=()=>{const p=music?.playback||runtime.playback;return p.queue[p.index];};
const currentVideoLink=()=>{
 const track=currentVideoTrack();return youtube.videoLink(track,videos.get(track));
};
app.get('/api/youtube/status',async(_q,r)=>{r.set('Cache-Control','no-store');try{r.json(await youtube.status());}catch(e){r.status(503).json({error:e.message});}});
app.get('/api/youtube/settings',(_q,r)=>r.set('Cache-Control','no-store').json(youtube.get()));
app.post('/api/youtube/settings',(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload before changing YouTube settings'});try{const saved=youtube.save(q.body);broadcast();r.set('Cache-Control','no-store').json(saved);}catch(e){r.status(409).json({error:e.message});}});
app.get('/api/video',(_q,r)=>r.set('Cache-Control','no-store').json(currentVideoLink()));
app.post('/api/video/youtube',(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload before linking a YouTube video'});try{videos.linkYoutube(currentVideoTrack(),q.body);videoRevision++;broadcast();r.json(currentVideoLink());}catch(e){r.status(409).json({error:e.message});}});
app.post('/api/video/timing',(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload before saving video timing'});try{const link=currentVideoLink();if(link.automatic){if(q.body.trackKey!==link.trackKey||q.body.id!==link.id||q.body.revision!==link.revision||Object.keys(q.body).some(k=>!['trackKey','id','revision','sync'].includes(k)))throw Error('Track or video changed. Reload before saving video timing.');videos.linkYoutube(currentVideoTrack(),{trackKey:link.trackKey,video:link.videoId,sync:q.body.sync});}else videos.timing(currentVideoTrack(),q.body);videoRevision++;broadcast();r.json(currentVideoLink());}catch(e){r.status(409).json({error:e.message});}});
app.get('/api/video/file/:id',(q,r)=>{const path=videos.path(q.params.id);if(!path)return r.sendStatus(404);r.set('Cache-Control','private, max-age=600').sendFile(q.params.id,{root:videos.directory,dotfiles:'deny'});});
app.post('/api/video/upload',async(q,r)=>{
  // A closing upstream connection can reset a proxy's upload if we reply while
  // it is still sending. Drain without buffering and wait for end before rejection.
  const rejectUpload=async(status,message)=>{q.resume();await finished(q,{cleanup:true,signal:AbortSignal.timeout(30000)});return r.status(status).json({error:message});};
  try{
    if(!validDeviceRequest(q))return await rejectUpload(403,'Reload TuneBox before linking a video');
    const track={...currentVideoTrack()};
    if(q.get('X-TuneBox-Track')&&q.get('X-TuneBox-Track')!==videos.get(track).trackKey)return await rejectUpload(409,'Track changed. Open video settings again.');
    const saved=await videos.upload(q,track,q.get('Content-Type')?.split(';')[0],q.get('Content-Length'));videoRevision++;broadcast();r.json(saved);
  }catch(error){if(!r.headersSent&&!r.destroyed)r.status(400).json({error:error.message});}
});
app.delete('/api/video', (q,r)=>{
  if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before removing a video'});
  try{const track=currentVideoTrack(),link=currentVideoLink();if(q.get('X-TuneBox-Track')&&q.get('X-TuneBox-Track')!==link.trackKey||q.get('X-TuneBox-Video')&&q.get('X-TuneBox-Video')!==link.id)return r.status(409).json({error:'Track or video changed. Reload before removing it.'});const result=videos.remove(track,{disableAutomatic:youtube.get().followCurrent});videoRevision++;broadcast();r.json(result);}catch(error){r.status(409).json({error:error.message});}
});
app.post('/api/display', (q,r) => {
  if (!validDeviceRequest(q)) return r.status(403).json({error:'Reload TuneBox before changing display settings'});
  try {
    displayConfiguration = displayStore.save(q.body);
    preferences.save(preferences.get().revision,{display:displayConfiguration});
    runtime.displayTimeoutMs = displayConfiguration.timeoutSeconds === 0 ? Infinity : displayConfiguration.timeoutSeconds * 1000;
    runtime.dispatch({type:'activity'});
    broadcast();
    r.json({ settings:displayConfiguration });
  } catch { r.status(400).json({error:'Invalid display settings'}); }
});
app.post('/api/reset',async(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload before resetting settings'});
 try{if(!['preferences','setup'].includes(q.body.kind)||q.body.confirmed!==true)throw Error('Confirm the reset');if(q.body.kind==='setup')await manage({command:'erase-setup',args:{confirmed:'ERASE TUNEBOX'}});const value=preferences.reset({setup:q.body.kind==='setup'});rmSync(join(stateDirectory,'room-profile.json'),{force:true});if(q.body.kind==='setup'){debug.clear();youtube.reset();syncProfiles.clear();}audioAnalysis.setEnabled(false);if(q.body.kind==='setup'){security.clear(q,r);writeFileSync(join(stateDirectory,'first-start'),'1\n',{mode:0o600});}applyPreferences(value);r.json({reset:true,restarting:q.body.kind==='setup',settings:value});}catch(e){r.status(409).json({error:e.message});}
});
app.post('/api/display/ready', (q,r) => {
  if (!validDeviceRequest(q)) return r.status(403).json({error:'Reload TuneBox before revealing the display'});
  try {
    const path='/run/daw-one-display/ready.json';
    writeFileSync(path+'.tmp',JSON.stringify({ready:true,observedAt:Date.now()})+'\n',{mode:0o660});
    renameSync(path+'.tmp',path);
    r.json({ready:true});
  } catch { r.json({ready:false,supported:false}); }
});
// User activity affects the shared display timer, never MA playback or verification.
app.post("/api/activity", (_q, r) => {
  const awake = runtime.device.displayAwake;
  runtime.dispatch({ type: "activity" });
  if (awake !== runtime.device.displayAwake) broadcast();
  r.json({ ok: true });
});
app.post("/api/boot/settings", (q, r) => {
  if (music)
    return r.status(409).json({
      error:
        "Live autoradio requires a verified route/station adapter; simulation settings only",
    });
  try {
    runtime.startupSettings = startupStore.save(q.body);
    runtime.record(
      Date.now(),
      "startup-settings",
      runtime.device.mode,
      "Saved for next simulated cold boot; current playback unchanged",
    );
    broadcast();
    r.json(snapshot());
  } catch {
    r.status(400).json({ error: "Startup settings could not be saved" });
  }
});
app.get('/api/share/playlist',async(q,r)=>{
 const url=preferences.get().prefs?.share?.playlistUrl;
 if(!url)return r.json({playlist:null});
 if(!library)return r.json({playlist:null,url});
 try{r.set('Cache-Control','no-store').json({playlist:await library.sharePlaylist(url),url});}catch{r.json({playlist:null,url});}
});
app.get('/api/library/artwork-for',async(q,r)=>{
 r.set('Cache-Control','no-store');
 try{r.json({artwork:library&&bluetoothState().active?await library.artworkFor(typeof q.query.title==='string'?q.query.title:'',typeof q.query.artist==='string'?q.query.artist:''):null});}catch{r.json({artwork:null});}
});
app.get('/api/library/about',async(q,r)=>{
 r.set('Cache-Control','no-store');
 if(!library)return r.json({about:null});
 try{r.json({about:await library.about(typeof q.query.key==='string'?q.query.key:'',{lang:q.query.lang==='nl'?'nl':'en',online:preferences.get().prefs?.albumStories!=='off'})});}catch{r.json({about:null});}
});
app.get("/api/library", async (q, r) => {
  if (!library)
    return r
      .status(409)
      .json({ error: "Live bibliotheek vereist Music Assistant-modus" });
  try {
    r.json(
      await library.browse({
        kind: q.query.type || "albums",
        q: q.query.q || "",
        offset: Number(q.query.offset || 0),
        parent: q.query.parent || "",
        favorite: q.query.favorite === "true",
        source:q.query.source||"all",
        pageSize:Number(q.query.pageSize||3),
      }),
    );
  } catch {
    r.status(503).json({
      error:
        "Bibliotheek niet beschikbaar; controleer verbinding, rechten en MA-versie",
    });
  }
});
async function musicControl(run){
  assertDeviceAvailable();
  if(bluetoothState().active||spotify.status().active)throw Error('Select Music Assistant before using its playback controls.');
  if(multiroom.busy||music?.controlBusy)throw Error('Wait for the room change to finish.');
  music.controlBusy=true;
  try{return await run();}finally{music.controlBusy=false;}
}
installMusicLikes(app,{music,security,validDeviceRequest,assertAvailable:()=>{
 assertDeviceAvailable();
 if(bluetoothState().active||spotify.status().active)throw Error('Select Music Assistant before liking this song.');
},requireTarget:requireControlTarget,rooms:()=>multiroom.status()});
app.post('/api/library/radio',async(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before starting radio.'});
 try{if(!q.body||Object.keys(q.body).some(k=>!['mediaKey','confirmReplace'].includes(k))||typeof q.body.confirmReplace!=='boolean')throw Error('Unexpected radio request');if(!library)throw Error('Connect Music Assistant to start radio.');await musicControl(()=>library.startRadio(q.body.mediaKey,{confirmReplace:q.body.confirmReplace}));r.json(snapshot());}
 catch(e){r.status(409).json({error:e.code==='queue-not-empty'?e.message:'Radio could not start. Check Music Assistant and whether this provider supports similar songs.',...(e.code==='queue-not-empty'?{code:e.code,upcoming:e.upcoming}:{})});}
});
app.post('/api/library/radio/stop',async(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before stopping radio.'});
 try{if(!q.body||Object.keys(q.body).some(k=>k!=='mediaKey'))throw Error('Unexpected radio request');if(!library)throw Error('Connect Music Assistant first.');await musicControl(()=>library.stopRadio(q.body.mediaKey));r.json(snapshot());}
 catch(e){r.status(409).json({error:'Track radio could not stop. Check Music Assistant and try again.'});}
});
app.post("/api/library/play", async (q, r) => {
  if (!library)
    return r.status(409).json({ error: "Live bibliotheek niet actief" });
  try {
    await musicControl(()=>library.enqueue(q.body.id, q.body.option, {confirmReplace:q.body.confirmReplace===true}));
    r.json(snapshot());
  } catch (e) {
    if(e.code==='queue-not-empty')return r.status(409).json({error:e.message,code:e.code,upcoming:e.upcoming});
    runtime.record(Date.now(),'library-play-rejected',runtime.device.mode,e.message);
    debug.record('music','library-play-rejected',{code:Number.isFinite(e.code)?e.code:0});
    r.status(409).json({
      error: e.message.startsWith("Music Assistant")
        ? "Music Assistant weigerde de actie; deze is niet opnieuw verstuurd"
        : e.message,
    });
  }
});
app.post('/api/library/save-queue',async(q,r)=>{
  if(!library)return r.status(409).json({error:'Live library not active'});
  if(!q.body||Object.keys(q.body).some(k=>k!=='name')||q.body.name!==undefined&&typeof q.body.name!=='string')return r.status(400).json({error:'Invalid playlist request'});
  try{r.set('Cache-Control','no-store').json(await musicControl(()=>library.saveQueue(q.body.name)));}
  catch(e){debug.record('music','save-queue-rejected',{});r.status(409).json({error:String(e.message).startsWith('Music Assistant')||/command|unknown/i.test(e.message)?'Music Assistant could not save the queue as a playlist. Nothing was replaced.':String(e.message).slice(0,160)});}
});
app.post('/api/library/favorite',async(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload before changing favorites'});
 try{security.requireAdmin(q);if(!library)throw Error('Connect Music Assistant first');if(!q.body||Object.keys(q.body).some(k=>!['id','enabled'].includes(k)))throw Error('Invalid favorite request');r.json(await musicControl(()=>library.favorite(q.body.id,q.body.enabled)));}
 catch(e){r.status(e.status||409).json({error:e.message.startsWith('Music Assistant')?'Music Assistant could not update the favorite. Reload to check its current state.':e.message});}
});
app.get("/api/artwork/:id", async (q, r) => {
  const cache=spotifyArtwork.has(q.params.id)?spotifyArtwork:artwork;
  if (!cache) return r.sendStatus(404);
  try {
    const image = await cache.get(q.params.id);
    r.set({
      "Content-Type": image.type,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    }).send(image.body);
  } catch {
    r.sendStatus(404);
  }
});
app.get("/api/state", (_q, r) => r.json(snapshot()));
app.get("/api/events", (q, r) => {
  r.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  r.flushHeaders();
  streamWriter.write(r, `data: ${JSON.stringify(snapshot())}\n\n`);
  clients.add(r);
  q.on("close", () => {
    clients.delete(r);
    streamWriter.remove(r);
  });
});
app.get("/api/scenarios", (_q, r) =>
  r.json(music ? [] : Object.keys(scenarios)),
);
const roomsFor = q => {const auth=security.status(q);return {...multiroom.status(),locked:auth.enabled&&!auth.unlocked};};
app.get('/api/rooms',async(q,r)=>{
  try{await multiroom.read();r.set('Cache-Control','no-store').json(roomsFor(q));}
  catch{r.status(503).json({error:'Rooms could not be refreshed. Check the Music Assistant connection.'});}
});
app.post('/api/rooms',async(q,r)=>{
  if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before changing rooms.'});
  try{assertDeviceAvailable();if(bluetoothState().active||spotify.status().active)throw Error('Select Music Assistant before changing rooms.');await multiroom.act(q.body);broadcast();r.set('Cache-Control','no-store').json({rooms:roomsFor(q),snapshot:snapshot()});}
  catch(e){r.status(e.status||400).json({error:e.message,rooms:roomsFor(q)});}
});
app.post("/api/player", async (q, r) => {
  try {
    assertDeviceAvailable();
    if(bluetoothState().active||spotify.status().active)throw Error('Select Music Assistant before selecting another player.');
    if (!music)
      throw Error("Select live music mode in server configuration first");
    await music.selectPlayer(q.body.id);
    r.json(snapshot());
  } catch (e) {
    r.status(400).json({ error: e.message });
  }
});
app.post("/api/scenario", (q, r) => {
  try {
    assertDeviceAvailable();
    if (music)
      return r
        .status(409)
        .json({ error: "Scenarios disabled in live music mode" });
    preparation.resetSimulation();if(buttonShutdown?.simulated)buttonShutdown=null;runScenario(runtime, q.body.name);
    broadcast();
    r.json(snapshot());
  } catch (e) {
    runtime.record(Date.now(), "error", runtime.device.mode, e.message);
    r.status(400).json({ error: e.message });
  }
});
/** Shared by the wall display and the phone remote, so both obey the same gates. */
async function playbackEvent(body){
    if(['volume','mute'].includes(body.type)&&outputVolume.state.supported){
      if(Object.keys(body).some(k=>!['type','value','outputId','target','sourceId'].includes(k)))throw Error('Unexpected local volume argument');
      const currentSource=bluetoothState(),sourceId=spotify.status().active?spotify.status().sessionId:currentSource.active?currentSource.sessionId:null,quiet=body.type==='mute'&&body.value===true||body.type==='volume'&&body.value===0;
      if(!quiet&&body.sourceId!==undefined&&body.sourceId!==sourceId)throw Error('The audio source changed. Adjust the current local volume again.');
      await outputVolume.control(body,{limit:savedVolumeLimit(preferences.get(),music?.config.volumeLimit??40),muteLevel:preferences.get().prefs.muteVolume});broadcast();return;
    }
    if(!['activity','display-timeout'].includes(body.type))assertDeviceAvailable();
    if(spotify.status().active&&!['activity','display-timeout'].includes(body.type)){await spotify.control(body);broadcast();return;}
    const bt=bluetoothState();
    if(body.sourceId!==undefined&&body.sourceId!==bt.sessionId)throw Error('The audio source changed; adjust its current volume again.');
    if(bt.active&&['play','pause','previous','next','seek','volume','mute','queue-select','queue-remove','queue-add','queue-move','queue-shuffle'].includes(body.type)){
      if(body.type!=='volume'||!Number.isInteger(body.value)||body.sourceId!==bt.sessionId||Object.keys(body).some(k=>!['type','value','sourceId'].includes(k)))throw Error('Control Bluetooth playback on your phone, or switch back to Music Assistant.');
      await manage({command:'bluetooth-volume',args:{value:body.value,sessionId:bt.sessionId}});broadcast();return;
    }
    if(body.type==='volume'&&Number.isFinite(body.value)&&body.value>preferences.get().maxVolume&&preferences.get().revision>0)throw Error('Volume exceeds the saved limit');
    if (['activity','display-timeout'].includes(body.type)) {
      runtime.dispatch(body);
    } else if (music) {
      const target=body.target===undefined?controlTarget(multiroom.status()):body.target;
      requireControlTarget(target,multiroom.status());
      const {target:_,...event}=body;
      // 3.19.1: while this TuneBox's own player is available, volume and mute are local (music.control targets it),
      // also with a group selected. A group level is set in Rooms; a member without volume control must not block it.
      await musicControl(async()=>{await music.refresh();requireControlTarget(target,multiroom.status());return music.control(event);});
      runtime.record(
        Date.now(),
        "music-command",
        runtime.device.mode,
        `Music Assistant ${body.type} completed`,
      );
    } else {if(standalone)throw Error('Choose a music source before using playback controls.');runtime.dispatch({...body,...(body.type==='mute'?{muteLevel:preferences.get().prefs.muteVolume}:{})});}
    broadcast();
}
app.post("/api/event", async (q, r) => {
  try {
    await playbackEvent(q.body);
    r.json(snapshot());
  } catch (e) {
    runtime.record(Date.now(), "error", runtime.device.mode, e.message);
    broadcast();
    r.status(music ? 409 : 400).json({ error: e.message });
  }
});
// ---- Phone remote control -------------------------------------------------
// A separate LAN listener runs only while a phone is paired or a QR code is shown.
const remotePort=Number(process.env.DAW_REMOTE_PORT||3005),remoteHost=process.env.DAW_REMOTE_HOST||'0.0.0.0';
let remoteServer=null,remoteStarting=null,remoteExpiry=null,remoteStop=null;
async function startRemoteServer(){
 clearTimeout(remoteStop);if(remoteServer)return;
 remoteStarting||=new Promise((resolve,reject)=>{const s=createServer((request,response)=>{request.remote=true;app(request,response);});s.once('error',reject);s.listen(remotePort,remoteHost,()=>{remoteServer=s;resolve();});}).finally(()=>{remoteStarting=null;});
 await remoteStarting;
}
// A revoked phone briefly still reaches the listener, so it can show "scan again" instead of an outage.
function stopRemoteServerWhenUnused(){
 if(remote.phones.length||remote.pairing()||sourcePhone.active()||!remoteServer)return;
 clearTimeout(remoteStop);remoteStop=setTimeout(()=>{if(remote.phones.length||remote.pairing()||sourcePhone.active()||!remoteServer)return;for(const c of remoteClients)c.end();remoteClients.clear();remoteServer.close();remoteServer=null;},Number(process.env.DAW_REMOTE_IDLE_MS||30000));remoteStop.unref();
}
const remoteStatus=()=>({phones:remote.list(),pairing:remote.pairing(),listening:!!remoteServer,address:remoteAddress(),port:remotePort,limit:8,pinRequired:remotePinRequired()});
// Hoisted: snapshot() may run during startup, before the security store is defined below.
function remoteNotifications(){try{const updates=simulatedManager?simulatedManager.status():updateStatus();return settingsAttention(snapshot(),updates,{}).filter(n=>!['unlock','setup'].includes(n.id));}catch{return [];}}
// phones: changes when a phone is paired, renamed, forgotten or given another role, so a phone re-reads its own role.
function phoneView(){let rooms=null;try{rooms=multiroom.status();}catch{}return {...remoteView(snapshot(),{notifications:remoteNotifications(),rooms}),phones:remote.revision};}
function remotePinRequired(){try{return security.status({headers:{}}).enabled===true;}catch{return false;}}
app.get('/api/remote/phones',(q,r)=>{try{security.requireAdmin(q);r.set('Cache-Control','no-store').json(remoteStatus());}catch(e){r.status(e.status||423).json({error:e.message});}});
// The Party sheet shows the pairing code without unlocking settings: when a settings PIN
// exists the phone must enter that PIN, so the code alone never grants control.
async function remotePairing(q,r,{party=false}={}){
 const status=()=>party?{...remoteStatus(),phones:remote.list().length}:remoteStatus();
 try{
  if(q.body?.action==='cancel'){remote.cancelPair();stopRemoteServerWhenUnused();return r.set('Cache-Control','no-store').json(status());}
  if(q.body?.action!=='start'||Object.keys(q.body).length!==1)throw Error('Unknown remote action');
  const address=process.env.DAW_REMOTE_ADDRESS||remoteAddress();if(!address)throw Error('Connect TuneBox to your home network first');
  const pair=remote.createPair({role:party?'guest':'owner'});await startRemoteServer();
  clearTimeout(remoteExpiry);remoteExpiry=setTimeout(stopRemoteServerWhenUnused,pair.expiresAt-Date.now()+1000);remoteExpiry.unref();
  r.set('Cache-Control','no-store').json({...status(),url:`http://${address}:${remotePort}/remote.html#pair=${pair.token}`,expiresAt:pair.expiresAt});
 }catch(e){r.status(e.status||409).json({error:e.code==='EADDRINUSE'?'The remote port is in use':e.message});}
}
// Where a person on the home network finishes onboarding of a Music Assistant server on this Pi.
app.get('/api/local-ma/address',(_q,r)=>{const address=process.env.DAW_REMOTE_ADDRESS||remoteAddress();r.set('Cache-Control','no-store').json({url:address?`http://${address}:8095`:null});});
app.post('/api/remote/pairing',async(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before pairing a remote'});return remotePairing(q,r);});
app.post('/api/remote/party',async(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before showing the party code'});return remotePairing(q,r,{party:true});});
app.post('/api/remote/forget',(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before forgetting a phone'});
 try{if(q.body?.all===true)remote.forgetAll();else if(typeof q.body?.id==='string')remote.forget(q.body.id);else throw Error('Choose a phone');for(const c of [...remoteClients])if(!remote.phone(c.req)){c.end();remoteClients.delete(c);}stopRemoteServerWhenUnused();r.set('Cache-Control','no-store').json(remoteStatus());}
 catch(e){r.status(409).json({error:e.message});}
});
// Routes below are reached by paired phones through the remote listener only.
const remoteOnly=(q,r)=>{if(q.remote)return true;r.status(404).json({error:'Not found'});return false;};
// 3.30.1: owner-only phone actions. Guests see them greyed; the server refuses them as well.
const ownerPhone=(q,r)=>{if(remote.owner(q))return true;r.status(403).json({error:'Only the owner\'s phone can do this.',code:'owner-only'});return false;};
app.get('/api/remote/session',(q,r)=>{if(!remoteOnly(q,r))return;const phone=remote.phone(q);r.set('Cache-Control','no-store').json({paired:!!phone,name:phone?.name||null,role:phone?.role||null});});
app.post('/api/remote/pair',(q,r)=>{
 if(!remoteOnly(q,r))return;
 try{if(!q.body||Object.keys(q.body).some(k=>!['token','name','pin'].includes(k)))throw Error('Unexpected pairing request');
  // With a settings PIN, the phone proves it knows that PIN before the single-use code is spent.
  if(remotePinRequired()){
   if(!remote.pairing())throw Error('This remote code expired or was already used. Show a new code on TuneBox.');
   if(q.body.pin===undefined)return r.status(403).json({error:'Enter the TuneBox settings PIN to pair this phone.',code:'pin-required'});
   try{security.verify(q.body.pin);}catch(e){return r.status(e.status||403).json({error:e.status===429?e.message:'That PIN is not correct.',code:e.status===429?'pin-locked':'pin-wrong'});}
  }
  // 3.30.1: a phone that proved the settings PIN is the owner's; otherwise the code decides (Settings: owner, Party or invitation: guest).
  const result=remote.complete(q.body.token,q.body.name,{owner:remotePinRequired()&&q.body.pin!==undefined});r.setHeader('Set-Cookie',remote.cookie(result.credential));clearTimeout(remoteExpiry);broadcast();r.set('Cache-Control','no-store').json({paired:true});}
 catch(e){r.status(403).json({error:e.message});}
});
// A paired phone can invite another phone: a new single-use code (10 minutes). A settings PIN still applies when the new phone pairs.
app.post('/api/remote/invite',(q,r)=>{if(!remoteOnly(q,r)||!ownerPhone(q,r))return;try{if(q.body&&Object.keys(q.body).length)throw Error('Unexpected invite request');const address=process.env.DAW_REMOTE_ADDRESS||remoteAddress();if(!address)throw Error('TuneBox is not on the home network');const pair=remote.createPair({role:'guest'});clearTimeout(remoteExpiry);remoteExpiry=setTimeout(stopRemoteServerWhenUnused,pair.expiresAt-Date.now()+1000);remoteExpiry.unref();debug.record('remote','invite',{accepted:true});broadcast();r.set('Cache-Control','no-store').json({url:`http://${address}:${remotePort}/remote.html#pair=${pair.token}`,expiresAt:pair.expiresAt,pinRequired:remotePinRequired()});}catch(e){r.status(409).json({error:e.message});}});
app.post('/api/remote/name',(q,r)=>{if(!remoteOnly(q,r))return;try{if(!q.body||Object.keys(q.body).some(k=>k!=='name'))throw Error('Unexpected phone name request');const result=remote.rename(remote.phone(q).id,q.body.name);broadcast();r.set('Cache-Control','no-store').json(result);}catch(e){r.status(400).json({error:e.message});}});
app.post('/api/remote/leave',(q,r)=>{if(!remoteOnly(q,r))return;try{remote.forget(remote.phone(q).id);}catch{}r.setHeader('Set-Cookie','tunebox_remote=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');setTimeout(stopRemoteServerWhenUnused,250).unref();r.json({paired:false});});
// Own screen-rest photo: a paired phone sends it, TuneBox itself accepts it (see server/rest-photo.js).
app.post('/api/remote/rest-photo',express.raw({type:'image/jpeg',limit:restPhotoLimits.bytes}),(q,r)=>{if(!remoteOnly(q,r)||!ownerPhone(q,r))return;try{const status=restPhoto.upload(q.body,remote.phone(q)?.name);debug.record('remote','rest-photo',{accepted:true});broadcast();r.json({pending:true,status});}catch(e){r.status(400).json({error:String(e.message).slice(0,120)});}});
app.get('/api/rest-photo/:which',(q,r)=>{const file=['current','pending'].includes(q.params.which)?restPhoto.file(q.params.which):null;if(!file)return r.status(404).json({error:'No photo'});r.set({'Content-Type':'image/jpeg','Cache-Control':'no-cache'}).sendFile(file.path);});
app.post('/api/rest-photo',(q,r)=>{if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before changing the photo'});try{const status=restPhoto.act(q.body?.action);broadcast();r.json(status);}catch(e){r.status(409).json({error:e.message});}});
app.get('/api/remote/state',(q,r)=>{if(!remoteOnly(q,r))return;r.set('Cache-Control','no-store').json(phoneView());});
app.get('/api/remote/events',(q,r)=>{
 if(!remoteOnly(q,r))return;
 if(remoteClients.size>=16)return r.status(429).json({error:'Too many remote connections'});
 r.set({"Content-Type":"text/event-stream","Cache-Control":"no-cache",Connection:"keep-alive","X-Accel-Buffering":"no"});r.flushHeaders();
 r.req=q;remoteWriter.write(r,`data: ${JSON.stringify(phoneView())}\n\n`);remoteClients.add(r);
 q.on('close',()=>{remoteClients.delete(r);remoteWriter.remove(r);});
});
app.post('/api/remote/event',async(q,r)=>{
 if(!remoteOnly(q,r))return;
 try{const view=phoneView(),body=remoteEvent(q.body,view);if(view.bluetooth&&!view.outputId&&body.type==='mute')throw Error('Use volume to quiet Bluetooth audio');
  await playbackEvent(view.bluetooth&&body.type==='volume'?{...body,sourceId:bluetoothState().sessionId}:body);debug.record('remote',body.type,{accepted:true});r.json(phoneView());}
 catch(e){debug.record('remote','rejected');r.status(409).json({error:String(e.message).slice(0,180),state:phoneView()});}
});
app.get('/api/remote/search',async(q,r)=>{
 if(!remoteOnly(q,r))return;
 try{if(!library)throw Error('Search needs Music Assistant');const text=typeof q.query.q==='string'?q.query.q.trim():'',offset=Number(q.query.offset||0);if(!text||text.length>120)throw Error('Type something to search');r.set('Cache-Control','no-store').json(await library.browse({kind:'tracks',q:text,offset}));}
 catch(e){r.status(409).json({error:e.message==='Music Assistant is niet verbonden'?'Music Assistant is not connected':String(e.message).slice(0,180)});}
});
app.post('/api/remote/play',async(q,r)=>{
 if(!remoteOnly(q,r))return;
 try{if(!library)throw Error('Search needs Music Assistant');if(!q.body||Object.keys(q.body).some(k=>!['id','option','confirmReplace'].includes(k))||typeof q.body.id!=='string'||!remoteQueueOptions.includes(q.body.option)||q.body.confirmReplace!==undefined&&typeof q.body.confirmReplace!=='boolean')throw Error('Choose play now or add to queue');
  await musicControl(()=>library.enqueue(q.body.id,q.body.option,{confirmReplace:q.body.confirmReplace===true}));debug.record('remote','library-'+q.body.option,{accepted:true});broadcast();r.json(phoneView());}
 catch(e){if(e.code==='queue-not-empty')return r.status(409).json({error:e.message,code:e.code,upcoming:e.upcoming});r.status(409).json({error:String(e.message).startsWith('Music Assistant')?'Music Assistant refused the request; it was not retried':String(e.message).slice(0,180)});}
});
// 3.28.8: a paired phone may start track radio from the song that plays now. The song is taken here, never from the
// phone, and waiting songs need the same confirmation as on TuneBox.
app.post('/api/remote/radio',async(q,r)=>{
 if(!remoteOnly(q,r))return;
 try{if(!q.body||Object.keys(q.body).some(k=>k!=='confirmReplace')||typeof q.body.confirmReplace!=='boolean')throw Error('Unexpected radio request');
  const view=phoneView();if(!view.radioAvailable||!library)throw Error('Track radio needs Music Assistant and a song from it.');
  const s=snapshot(),track=s.playback?.queue?.[s.playback?.index||0];
  await musicControl(()=>library.startRadio(track.mediaKey,{confirmReplace:q.body.confirmReplace}));debug.record('remote','radio',{accepted:true});broadcast();r.json(phoneView());}
 catch(e){if(e.code==='queue-not-empty')return r.status(409).json({error:e.message,code:e.code,upcoming:e.upcoming});r.status(409).json({error:String(e.message).startsWith('Track radio')||String(e.message).startsWith('Unexpected')?e.message:'Radio could not start. Check Music Assistant and whether this provider supports similar songs.'});}
});
// 3.30.1: an owner phone may like the song that plays now (the same add-only Like as the heart on TuneBox).
app.post('/api/remote/like',async(q,r)=>{
 if(!remoteOnly(q,r)||!ownerPhone(q,r))return;
 try{assertDeviceAvailable();if(bluetoothState().active||spotify.status().active)throw Error('Select Music Assistant before liking this song.');
  const result=await likeCurrent(q.body,{music,requireTarget:requireControlTarget,rooms:()=>multiroom.status()});debug.record('remote','like',{accepted:true});broadcast();r.json({...result,state:phoneView()});}
 catch(e){r.status(409).json({error:String(e.message).startsWith('Music Assistant')&&!e.message.includes('unavailable')?'Music Assistant could not confirm the like. Check its current state.':String(e.message).slice(0,180),state:phoneView()});}
});
// 3.30.9: an owner phone may start the tick check, mark ticks and stop it (the same read-only check as Settings).
app.post('/api/remote/ticks',(q,r)=>{
 if(!remoteOnly(q,r)||!ownerPhone(q,r))return;
 try{const b=q.body||{};if(Object.keys(b).length!==1||!['start','mark','stop'].includes(b.action))throw Error('Choose start, mark or stop');
  b.action==='start'?tickCheck.start():b.action==='mark'?tickCheck.mark():tickCheck.stop();
  debug.record('remote','ticks-'+b.action,{accepted:true});r.json(phoneView());}
 catch(e){r.status(409).json({error:String(e.message).slice(0,120),state:phoneView()});}
});
// 3.30.1: an owner phone may put the screen to rest now (like the short button press) or wake it. Music is unchanged.
// 3.30.3: or turn the backlight off now (the same screen-off as screen preservation).
app.post('/api/remote/display',(q,r)=>{
 if(!remoteOnly(q,r)||!ownerPhone(q,r))return;
 try{if(!q.body||Object.keys(q.body).length!==1||!['rest','off','wake'].includes(q.body.action))throw Error('Choose rest, off or wake');
  if(q.body.action==='wake')runtime.dispatch({type:'activity'});else{runtime.dispatch({type:'display-timeout'});screenOffNow=q.body.action==='off';}
  debug.record('remote','display-'+q.body.action,{accepted:true});broadcast();r.json(phoneView());}
 catch(e){r.status(409).json({error:String(e.message).slice(0,180)});}
});
// 3.30.1: an owner phone may switch Keep playing, the one TuneBox-wide playback choice shown on the phone.
app.post('/api/remote/keep-playing',(q,r)=>{
 if(!remoteOnly(q,r)||!ownerPhone(q,r))return;
 try{if(!q.body||Object.keys(q.body).length!==1||typeof q.body.enabled!=='boolean')throw Error('Choose on or off');if(snapshot().mode!=='music-assistant')throw Error('Keep playing needs Music Assistant');
  const current=preferences.get(),value=preferences.save(current.revision,{prefs:{...current.prefs,keepPlaying:q.body.enabled}});applyPreferences(value);debug.record('remote','keep-playing',{accepted:true});broadcast();r.json(phoneView());}
 catch(e){r.status(409).json({error:String(e.message).slice(0,180)});}
});
// 3.30.2: play a waiting song from the phone (any paired phone, like skipping) or remove one (owner phones).
app.post('/api/remote/queue',async(q,r)=>{
 if(!remoteOnly(q,r))return;
 try{const action=q.body?.action,shuffle=action==='shuffle';
  if(!q.body||Object.keys(q.body).some(k=>!['action','id','target','shift'].includes(k))||!['play','remove','up','down','move','shuffle'].includes(action)||(shuffle?q.body.id!==undefined:typeof q.body.id!=='string')||(action==='move')!==(q.body.shift!==undefined))throw Error('Choose a song in the queue');
  // 3.30.4: moving songs and shuffling change the order for everyone, so they are for owner phones, like removing.
  if(action!=='play'&&!remote.owner(q))return r.status(403).json({error:'Only the owner\'s phone can do this.',code:'owner-only'});
  const view=phoneView();if(!view.queueEditable)throw Error('The queue can be changed with Music Assistant only.');
  if(!shuffle&&!view.playback.queue.some(t=>t.id===q.body.id))throw Error('Queue selection expired. Refresh the queue.');
  const target=q.body.target!==undefined?{target:q.body.target}:{};
  await playbackEvent(shuffle?{type:'queue-shuffle',...target}:action==='move'||action==='up'||action==='down'?{type:'queue-move',id:q.body.id,shift:action==='move'?q.body.shift:action==='up'?-1:1,...target}:{type:action==='play'?'queue-select':'queue-remove',id:q.body.id,...target});
  debug.record('remote','queue-'+action,{accepted:true});r.json(phoneView());}
 catch(e){r.status(409).json({error:String(e.message).slice(0,180),state:phoneView()});}
});
// 3.30.2: owner phones may Play along with a playing room or leave the group, through the same confirmed room actions.
app.post('/api/remote/rooms',async(q,r)=>{
 if(!remoteOnly(q,r)||!ownerPhone(q,r))return;
 try{if(!q.body||Object.keys(q.body).some(k=>!['action','targetId','revision'].includes(k))||!['join','leave'].includes(q.body.action)||typeof q.body.revision!=='string')throw Error('Choose a room');
  assertDeviceAvailable();if(bluetoothState().active||spotify.status().active)throw Error('Select Music Assistant before changing rooms.');
  const rooms=remoteRooms(multiroom.status());if(!rooms)throw Error('Connect Music Assistant to control rooms.');
  if(q.body.revision!==rooms.revision)throw Error('The rooms changed. Check them again.');
  const localId=multiroom.status().localId;
  if(q.body.action==='join'){const target=rooms.targets.find(p=>p.id===q.body.targetId);if(!target)throw Error('This room cannot be joined right now.');if(!rooms.volumeReady)throw Error('Lower the TuneBox volume before playing along.');
   await multiroom.act({action:'join',playerId:localId,targetId:target.id,revision:rooms.revision,confirmed:true,...(target.stopOwn?{stopOwn:true}:{})});}
  else{if(!rooms.joined)throw Error('TuneBox is not in a group.');await multiroom.act({action:'leave',playerId:localId,revision:rooms.revision,confirmed:true});}
  debug.record('remote','rooms-'+q.body.action,{accepted:true});broadcast();r.json(phoneView());}
 catch(e){r.status(409).json({error:String(e.message).slice(0,180),state:phoneView()});}
});
// 3.30.2: browse the Music Assistant library from the phone (read-only; playing uses /api/remote/play).
app.get('/api/remote/browse',async(q,r)=>{
 if(!remoteOnly(q,r))return;
 try{if(!library)throw Error('Browsing needs Music Assistant');const kind=q.query.type,parent=typeof q.query.parent==='string'?q.query.parent:'',offset=Number(q.query.offset||0);
  if(!['albums','artists','playlists','radios','tracks'].includes(kind)||parent.length>200)throw Error('Choose what to browse');
  r.set('Cache-Control','no-store').json(await library.browse({kind,offset,parent,favorite:q.query.favorite==='true',pageSize:12}));}
 catch(e){r.status(409).json({error:e.message==='Music Assistant is niet verbonden'?'Music Assistant is not connected':/^(Browsing|Choose)/.test(e.message)?e.message:'The library could not be loaded. Try again.'});}
});
// 3.30.2: owner phones may change the TuneBox look: the sound visualizer and the Retro ride.
app.post('/api/remote/look',(q,r)=>{
 if(!remoteOnly(q,r)||!ownerPhone(q,r))return;
 try{if(!q.body||!Object.keys(q.body).length||Object.keys(q.body).some(k=>!['visualizer','effects'].includes(k)))throw Error('Choose a look');
  if(q.body.visualizer!==undefined&&!['off','light','meters','spectrum'].includes(q.body.visualizer))throw Error('Choose a visualizer');
  if(q.body.effects!==undefined&&typeof q.body.effects!=='boolean')throw Error('Choose on or off');
  const current=preferences.get(),value=preferences.save(current.revision,{prefs:{...current.prefs,...(q.body.visualizer!==undefined?{visualizer:q.body.visualizer}:{}),...(q.body.effects!==undefined?{nowPlayingEffects:q.body.effects}:{})}});
  applyPreferences(value);debug.record('remote','look',{accepted:true});broadcast();r.json(phoneView());}
 catch(e){r.status(409).json({error:String(e.message).slice(0,180)});}
});
// 3.30.2: crossfade from an owner phone, read and saved exactly as on TuneBox (Music Assistant's own setting).
app.get('/api/remote/crossfade',async(q,r)=>{if(!remoteOnly(q,r))return;try{if(!music||music.status!=='connected'||!music.config.playerId)return r.json({supported:false,reason:'not-connected'});r.set('Cache-Control','no-store').json((await readCrossfade()).state);}catch{r.json({supported:false,reason:'unavailable'});}});
app.post('/api/remote/crossfade',async(q,r)=>{
 if(!remoteOnly(q,r)||!ownerPhone(q,r))return;
 try{if(!music||music.status!=='connected'||!music.config.controlEnabled)throw Error('Connect Music Assistant with control enabled first.');if(!q.body||Object.keys(q.body).some(k=>!['enabled','seconds','mode'].includes(k)))throw Error('Invalid crossfade request');
  const current=await readCrossfade();await current.save(crossfadeValues(current.state,q.body));debug.record('remote','crossfade',{accepted:true});r.json((await readCrossfade()).state);}
 catch(e){r.status(409).json({error:String(e.message).slice(0,160)});}
});
// On TuneBox only: the owner decides which paired phone is an owner phone and which is a guest.
app.post('/api/remote/role',(q,r)=>{
 if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before changing a phone'});
 try{security.requireAdmin(q);if(!q.body||Object.keys(q.body).some(k=>!['id','role'].includes(k))||typeof q.body.id!=='string')throw Error('Choose a phone');remote.setRole(q.body.id,q.body.role);broadcast();r.set('Cache-Control','no-store').json(remoteStatus());}
 catch(e){r.status(e.status||409).json({error:e.message});}
});
if(remote.phones.length)startRemoteServer().catch(e=>console.error('Remote control listener unavailable:',e.code||e.message));
// Public documentation only; never expose the repository root or configuration.
app.get(["/docs", "/docs/"], (_q, r) =>
  r
    .type("html")
    .send(
      `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DAW ONE installation</title><body style="background:#111417;color:#f2efe9;font:18px Arial;padding:24px;line-height:1.7"><h1>DAW ONE installation and kiosk</h1><ul><li><a style="color:#c9a674" href="/docs/mac-vm.md">Mac ARM64 VM setup</a></li><li><a style="color:#c9a674" href="/docs/mac-vm.md">Mac ARM64 VM setup</a></li><li><a style="color:#c9a674" href="/docs/pi-first-run.md">Pi first installation and Music Assistant test</a></li><li><a style="color:#c9a674" href="/docs/display-modes.md">HDMI / DSI kiosk modes</a></li><li><a style="color:#c9a674" href="/docs/music-assistant.md">Music Assistant configuration</a></li><li><a style="color:#c9a674" href="/docs/raspberry-pi.md">Raspberry Pi deployment details</a></li></ul></body></html>`,
    ),
);
app.use(
  "/docs",
  express.static(fileURLToPath(new URL("../docs", import.meta.url)), {
    dotfiles: "deny",
    index: false,
    setHeaders: (r, path) => {
      if (path.endsWith(".md"))
        r.setHeader("Content-Type", "text/plain; charset=utf-8");
    },
  }),
);
app.use(express.static(fileURLToPath(new URL("../dist", import.meta.url))));
app.use((error, _q, r, _next) =>
  r.status(400).json({ error: "Invalid request" }),
);
const clock = setInterval(() => {
  const now = Date.now();
  if (runtime.sensors.heartbeatEnabled) runtime.sensors.lastHeartbeat = now;
  const before = runtime.device;
  presence.tick(preferences.get(),runtime,now);
  const screenChanged=updateScreenOff(now);
  publishDisplay();
  const savedTimeout=runtime.displayTimeoutMs;
  if(presence.value.status==='ok')runtime.displayTimeoutMs=Infinity;
  runtime.dispatch({ type: "tick" }, now);
  runtime.displayTimeoutMs=savedTimeout;
  if (
    before.mode !== runtime.device.mode ||
    before.displayAwake !== runtime.device.displayAwake || screenChanged ||
    (!music && runtime.playback.playing)
  )
    broadcast();
}, 500);
clock.unref();
const inventoryClock = setInterval(() => {
  inventory = bootInventory();
}, 30000);
inventoryClock.unref();
const hostClock=setInterval(()=>{host.sample();updatePowerHistory();debug.record('host','sample',{cpuPercent:host.value.cpu.usagePercent,availableMiB:host.value.memory.availableBytes/1048576,temperatureC:host.value.cpu.temperatureC});broadcast();},5000);hostClock.unref();
const keepalive = setInterval(() => {
  for (const c of clients)
    if (!streamWriter.blocked(c)) streamWriter.write(c, ": heartbeat\n\n");
}, 15000);
keepalive.unref();
const server = app.listen(
  Number(process.env.PORT || 3001),
  process.env.HOST || "127.0.0.1",
  () => console.log(`DAW ONE · ${config.mode} music · SIMULATED HARDWARE`),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    restartWatch.stopped();clearInterval(restartBeat);
    phoneServer?.close();
    for(const c of remoteClients)c.end();remoteServer?.close();
    clearTimeout(sourcePhoneExpiry);sourcePhone.clear();spotify.close();playbackDiagnostics.close();musicRecovery.close();music?.stop();
    audioFrames.close();audioAnalysis.close();automaticSound.close();localAudio.close();
    for (const c of clients) c.end();
    clearInterval(clock);
    clearInterval(inventoryClock);
    clearInterval(hostClock);
    clearInterval(keepalive);
    server.close(() => process.exit(0));
  });
