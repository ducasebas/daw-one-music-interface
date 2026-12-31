import {sourceSession,listeningSource} from '../shared/listening-sources.js';
import {ampPercent} from '../shared/volume-curve.js';
import {requireControlTarget} from '../shared/control-target.js';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {networkInterfaces} from 'node:os';
import {controlVolumeLimit} from '../shared/volume.js';
import {resolveTheme,themeVariables} from '../shared/themes.js';
import {sourceQuality} from '../shared/now-playing.js';
import {startupJoinTargets} from '../shared/multiroom.js';

/**
 * Phone remote control. A phone pairs once by scanning a single-use QR code shown on
 * TuneBox and then keeps a revocable, hashed credential until it is forgotten on the
 * device. Remote phones only reach playback, volume and search; never settings.
 *
 * 3.30.1: each phone has a role. A phone paired from TuneBox Settings, or one that proved the settings
 * PIN, is an owner phone; one paired with the Party code or a phone invitation is a guest. Phones paired
 * before 3.30.1 stay owners. Owners may also like songs, rest the screen and change TuneBox-wide choices;
 * the owner can change any role on TuneBox itself.
 */
export const remoteRoles=Object.freeze(['owner','guest']);
const hash=value=>createHash('sha256').update(value).digest('hex');
export const remoteLimits=Object.freeze({phones:8,pairMs:600000,volumeStep:10,nameLength:40});
export const remoteEvents=Object.freeze(['play','pause','next','previous','volume','mute','seek']);
// 3.28.8: the phone shows the waiting queue (a short window) and may seek where TuneBox itself allows it.
export const remoteQueueLength=12;
export const remoteQueueOptions=Object.freeze(['replace','next','add']);
const cleanName=value=>typeof value==='string'?value.replace(/[\x00-\x1f\x7f<>]/g,'').trim().slice(0,remoteLimits.nameLength):'';

export class RemoteAccess{
 constructor(directory,{now=Date.now}={}){
  this.directory=directory;this.path=join(directory,'remote.json');this.now=now;this.pair=null;this.invalid=false;this.phones=[];this.revision=0;
  try{const raw=readFileSync(this.path,'utf8');if(raw.length>16384)throw Error();const data=JSON.parse(raw);if(!Array.isArray(data?.phones))throw Error();
   this.phones=data.phones.filter(p=>/^[a-f0-9]{16}$/.test(p?.id)&&/^[a-f0-9]{64}$/.test(p?.hash)).slice(0,remoteLimits.phones).map(p=>({id:p.id,hash:p.hash,name:cleanName(p.name)||'Phone',role:p.role==='guest'?'guest':'owner',createdAt:Number(p.createdAt)||0,lastSeenAt:Number(p.lastSeenAt)||0}));}
  catch(e){this.invalid=e.code!=='ENOENT';this.phones=[];}
 }
 persist(){mkdirSync(this.directory,{recursive:true,mode:0o700});writeFileSync(this.path+'.tmp',JSON.stringify({phones:this.phones})+'\n',{mode:0o600});renameSync(this.path+'.tmp',this.path);this.invalid=false;this.revision++;}
 /** One active QR code at a time; showing a new code invalidates the previous one. */
 createPair({role='guest'}={}){if(this.phones.length>=remoteLimits.phones)throw Error('Forget a phone before pairing another one');const token=randomBytes(24).toString('hex');this.pair={key:hash(token),expires:this.now()+remoteLimits.pairMs,role:role==='owner'?'owner':'guest'};return {token,expiresAt:this.pair.expires};}
 cancelPair(){this.pair=null;}
 pairing(){return !!this.pair&&this.pair.expires>this.now();}
 complete(token,name,{owner=false}={}){
  const key=hash(typeof token==='string'?token:'');
  if(!this.pair||this.pair.expires<=this.now()||key.length!==this.pair.key.length||!timingSafeEqual(Buffer.from(key),Buffer.from(this.pair.key)))throw Error('This remote code expired or was already used. Show a new code on TuneBox.');
  if(this.phones.length>=remoteLimits.phones)throw Error('Forget a phone before pairing another one');
  const role=owner===true||this.pair.role==='owner'?'owner':'guest';
  this.pair=null;const id=randomBytes(8).toString('hex'),secret=randomBytes(32).toString('hex'),at=this.now();
  this.phones.push({id,hash:hash(secret),name:cleanName(name)||'Phone',role,createdAt:at,lastSeenAt:at});this.persist();
  return {id,role,credential:id+'.'+secret};
 }
 credential(request){const c=request.headers?.cookie||'';return c.split(';').map(v=>v.trim()).find(v=>v.startsWith('tunebox_remote='))?.slice(15)||'';}
 phone(request){
  const match=/^([a-f0-9]{16})\.([a-f0-9]{64})$/.exec(this.credential(request));if(!match)return null;
  const phone=this.phones.find(p=>p.id===match[1]);if(!phone)return null;const given=hash(match[2]);
  if(!timingSafeEqual(Buffer.from(given),Buffer.from(phone.hash)))return null;
  // Throttle writes: last use is informational and must not wear the SD card.
  if(this.now()-phone.lastSeenAt>3600000){phone.lastSeenAt=this.now();try{this.persist();}catch{}}
  return phone;
 }
 cookie(credential){return `tunebox_remote=${credential}; HttpOnly; SameSite=Strict; Path=/; Max-Age=315360000`;}
 list(){return this.phones.map(({id,name,role,createdAt,lastSeenAt})=>({id,name,role,createdAt,lastSeenAt}));}
 owner(request){return this.phone(request)?.role==='owner';}
 setRole(id,role){if(!remoteRoles.includes(role))throw Error('Choose owner or guest');const phone=this.phones.find(p=>p.id===id);if(!phone)throw Error('This phone is no longer paired');const previous=phone.role;phone.role=role;try{this.persist();}catch(e){phone.role=previous;throw e;}return this.list();}
 rename(id,name){const value=cleanName(name);if(!value)throw Error('Choose a name for this phone');const phone=this.phones.find(p=>p.id===id);if(!phone)throw Error('This phone is no longer paired');const previous=phone.name;phone.name=value;try{this.persist();}catch(e){phone.name=previous;throw e;}return {name:value};}
 forget(id){const before=this.phones.length;this.phones=this.phones.filter(p=>p.id!==id);if(this.phones.length===before)throw Error('This phone is no longer paired');this.persist();return this.list();}
 forgetAll(){this.phones=[];this.pair=null;this.persist();return [];}
}

/** The LAN address a phone can reach. The setup hotspot and loopback are never offered. */
export function remoteAddress(interfaces=networkInterfaces()){
 const rows=[];for(const [name,list] of Object.entries(interfaces))for(const row of list||[])if((row.family==='IPv4'||row.family===4)&&!row.internal&&row.address!=='10.42.0.1'&&!/^169\.254\./.test(row.address))rows.push({name,address:row.address});
 rows.sort((a,b)=>(/^(eth|en)/.test(a.name)?0:1)-(/^(eth|en)/.test(b.name)?0:1));
 return rows[0]?.address||null;
}

const text=(v,max=120)=>typeof v==='string'?v.slice(0,max):'';
// 3.30.5: seconds of music left: the rest of this song plus every waiting song.
function queueLeft(p,bluetooth){
 if(bluetooth||!Array.isArray(p.queue))return 0;
 const i=p.index||0,current=p.queue[i],seconds=t=>Number.isFinite(Number(t?.duration))&&Number(t.duration)>0?Number(t.duration):0;
 return Math.round(Math.max(0,seconds(current)-(Number(p.position)||0))+p.queue.slice(i+1).reduce((sum,t)=>sum+seconds(t),0));
}
function remoteQueue(p,bluetooth){
 if(bluetooth||!Array.isArray(p.queue))return [];
 return p.queue.slice((p.index||0)+1,(p.index||0)+1+remoteQueueLength).filter(t=>typeof t?.title==='string').map(t=>({...(typeof t.id==='string'&&t.id.length<=200?{id:t.id}:{}),title:text(t.title),artist:text(t.artist),...(typeof t.artwork==='string'&&t.artwork.startsWith('/api/artwork/')?{artwork:t.artwork}:{})}));
}
function remoteNext(p,bluetooth){
 if(bluetooth||!Array.isArray(p.queue))return null;
 const next=p.queue[(p.index||0)+1];
 return next&&typeof next.title==='string'?{title:text(next.title),artist:text(next.artist)}:null;
}
/** The TuneBox skin colours and font family only, so the phone feels like the same device. */
/** 3.30.2: what the phone needs for Play along and Leave group, from the same room state as TuneBox's own Play along:
 * playing rooms this TuneBox can join (stopping its own music first when that is the only thing in the way). */
export function remoteRooms(state){
 if(!state?.connected||!Array.isArray(state.rooms)||!state.rooms.length)return null;
 const local=state.rooms.find(p=>p.id===state.localId);if(!local)return null;
 const parent=local.parentId?state.rooms.find(p=>p.id===local.parentId):null;
 const own=local.state==='playing'&&!local.parentId&&!local.members?.length;
 let targets=startupJoinTargets(state).map(p=>({...p,stopOwn:false}));
 if(!targets.length&&own&&state.controlEnabled)targets=startupJoinTargets({...state,rooms:state.rooms.map(p=>p.id===local.id?{...p,state:'paused'}:p)}).map(p=>({...p,stopOwn:true}));
 return {revision:typeof state.revision==='string'?state.revision:'',busy:state.busy===true,controlEnabled:state.controlEnabled===true,
  joined:parent?{id:parent.id,name:text(parent.name,60)}:null,leading:Array.isArray(local.members)&&local.members.length>0,
  volume:Number.isFinite(local.volume)?local.volume:null,volumeReady:Number.isFinite(local.volume)&&local.volume<=(state.localLimit??state.limit),
  targets:targets.slice(0,6).map(p=>({id:p.id,name:text(p.name,60),title:text(p.title),artist:text(p.artist),stopOwn:p.stopOwn}))};
}

export function remoteStyle(snapshot){
 try{
  const theme=resolveTheme(snapshot?.preferences?.themePreferences,{device:snapshot?.device,playback:snapshot?.playback});
  const v=themeVariables(theme);
  const choice=snapshot?.preferences?.prefs?.font||'inter';
  const font=choice==='inter'?'"Inter Variable", Inter, sans-serif':choice==='manrope-heavy'?'Manrope, sans-serif':v['--font'];
  return {skin:theme.id,background:v['--background'],surface:v['--surface'],text:v['--text'],muted:v['--muted'],accent:v['--accent'],font,weight:choice==='manrope-heavy'?'heavy':'normal',radius:v['--radius']};
 }catch{return null;}
}
function remoteLike(snapshot,bluetooth){
 const value=snapshot?.musicLikes;
 if(bluetooth||!value?.available||typeof value.key!=='string'||snapshot?.sources?.active&&snapshot.sources.active!=='music-assistant')return null;
 return {key:value.key,state:value.state,accounts:(value.accounts||[]).slice(0,4).map(a=>({domain:a.domain,state:a.state}))};
}
/** Only what a remote needs. No settings, network names, telemetry or tokens. */
export function remoteView(snapshot,{notifications=[],rooms=null}={}){
 const p=snapshot?.playback||{},track=Array.isArray(p.queue)?p.queue[p.index||0]:null,bluetooth=snapshot?.bluetooth?.active===true;
 const output=snapshot.outputVolume?.supported?snapshot.outputVolume:null;
 const volume=output?output.value:bluetooth?(Number.isInteger(snapshot.bluetooth.volume)?snapshot.bluetooth.volume:null):Number.isFinite(p.volume)?p.volume:Number.isFinite(snapshot?.audio?.volume)?snapshot.audio.volume:null;
 const muted=output?output.muted:bluetooth?volume===0:typeof p.muted==='boolean'?p.muted:snapshot?.audio?.muted===true;
 return {
  name:'TuneBox',language:snapshot?.preferences?.language==='nl'?'nl':'en',mode:snapshot?.mode==='standalone'?'standalone':snapshot?.mode==='music-assistant'?'music-assistant':'simulation',controlTarget:bluetooth?null:snapshot?.controlTarget||null,
  searchAvailable:snapshot?.mode==='music-assistant'&&snapshot?.musicAssistant?.status==='connected'&&!bluetooth,
  bluetooth,source:listeningSource(snapshot),
  // 3.30.9: whether the tick check runs, so an owner phone can mark ticks.
  tickCheck:snapshot?.tickCheck?{state:snapshot.tickCheck.state,ticks:snapshot.tickCheck.ticks,secondsLeft:snapshot.tickCheck.secondsLeft,summary:snapshot.tickCheck.summary}:null,
  outputId:output?.sessionId||null,
  sourceId:sourceSession(snapshot),
  playback:{connected:p.connected===true,playing:p.playing===true,capabilities:(p.capabilities||[]).filter(c=>['play','pause','next','previous','seek'].includes(c)),position:Number.isFinite(p.position)?p.position:0,observedAt:Number.isFinite(p.observedAt)?p.observedAt:0,
   title:typeof track?.title==='string'?track.title:'',artist:typeof track?.artist==='string'?track.artist:'',album:typeof track?.album==='string'?track.album:'',
   duration:Number.isFinite(track?.duration)?track.duration:null,artwork:typeof track?.artwork==='string'&&track.artwork.startsWith('/api/artwork/')?track.artwork:null,
   volume,muted,playerName:typeof p.playerName==='string'?p.playerName.slice(0,60):'',
   // GUI 3.11: the same calm presentation as the wall: what plays next and the source quality.
   next:remoteNext(p,bluetooth),quality:bluetooth?null:sourceQuality(p.sourceFormat),
   seekable:!bluetooth&&(p.capabilities||[]).includes('seek')&&Number.isFinite(track?.duration)&&track.duration>0&&snapshot?.preferences?.prefs?.seekEnabled!==false,
   queue:remoteQueue(p,bluetooth),queueLeft:queueLeft(p,bluetooth),upcoming:bluetooth?0:Number.isInteger(p.upcoming)?p.upcoming:Math.max(0,(Array.isArray(p.queue)?p.queue.length:0)-1-(p.index||0)),
   locked:bluetooth?0:Number.isInteger(p.locked)?Math.max(0,Math.min(3,p.locked)):0,
   radio:p.radio===true,genre:Array.isArray(track?.genres)?track.genres.filter(g=>typeof g==='string').slice(0,3).map(g=>g.slice(0,40)):[]},
  // Start track radio from the current song: Music Assistant only, never for Bluetooth or Spotify.
  radioAvailable:snapshot?.mode==='music-assistant'&&snapshot?.musicAssistant?.status==='connected'&&!bluetooth&&listeningSource(snapshot)!=='spotify'&&typeof track?.mediaKey==='string'&&track.mediaKey.length>0,
  keepPlaying:snapshot?.mode==='music-assistant'?snapshot?.preferences?.prefs?.keepPlaying!==false:null,
  // 3.30.1: the same Like state as the heart on TuneBox (owner phones may press it) and whether the screen rests.
  like:remoteLike(snapshot,bluetooth),
  display:{awake:snapshot?.device?.displayAwake!==false,off:snapshot?.screenOff===true},
  // 3.30.2: Play along / Leave group, the TuneBox look (visualizer and Retro ride) and library browsing.
  rooms:snapshot?.mode==='music-assistant'&&!bluetooth&&listeningSource(snapshot)!=='spotify'?remoteRooms(rooms):null,
  look:{visualizer:['off','light','meters','spectrum'].includes(snapshot?.preferences?.prefs?.visualizer)?snapshot.preferences.prefs.visualizer:'off',effects:snapshot?.preferences?.prefs?.nowPlayingEffects===true},
  queueEditable:snapshot?.mode==='music-assistant'&&snapshot?.musicAssistant?.status==='connected'&&!bluetooth&&listeningSource(snapshot)!=='spotify',
  style:remoteStyle(snapshot),
  // GUI 3.15: TuneBox notifications (update offer, Music Assistant offline, hardware) reach paired phones too.
  notifications:(Array.isArray(notifications)?notifications:[]).slice(0,6).filter(n=>typeof n?.id==='string'&&typeof n.title==='string').map(n=>({id:n.id.slice(0,40),title:n.title.slice(0,80),detail:typeof n.detail==='string'?n.detail.replace(/\{(\w+)\}/g,(all,k)=>n.params&&Object.hasOwn(n.params,k)?String(n.params[k]):all).slice(0,160):''})),
  volumeLimit:bluetooth&&Number.isInteger(snapshot.bluetooth.limit)?snapshot.bluetooth.limit:output?ampPercent(controlVolumeLimit(snapshot||{})):controlVolumeLimit(snapshot||{}),
 };
}

/**
 * Validates a remote playback command. Volume may only rise by a bounded step per
 * command, so a stray tap or slider jump on a phone can never leap to loud.
 */
export function remoteEvent(body,view){
 if(!body||typeof body!=='object'||Array.isArray(body)||!remoteEvents.includes(body.type))throw Error('This remote can only play, pause, skip, scrub and change volume');
 if(view.outputId&&['volume','mute'].includes(body.type)){
  if(Object.keys(body).some(k=>!['type','value','outputId','sourceId','target'].includes(k)))throw Error('Unexpected local volume argument');
  const quiet=body.type==='mute'&&body.value===true||body.type==='volume'&&body.value===0;
  if(!quiet&&body.outputId!==undefined&&body.outputId!==view.outputId)throw Error('The local amplifier restarted. Adjust its current volume again.');
  if(!quiet&&body.sourceId!==undefined&&body.sourceId!==view.sourceId)throw Error('The audio source changed. Adjust the current local volume again.');
  // Legacy targets cannot redirect this command to a group. The amplifier ID is independent of it.
  const event=remoteEvent({type:body.type,value:body.value},{...view,outputId:null});
  return {...event,outputId:view.outputId,sourceId:view.sourceId};
 }
 if(body.target!==undefined){const {target,...event}=body;requireControlTarget(target,{selectedId:view.controlTarget?.playerId,revision:view.controlTarget?.revision});return {...remoteEvent(event,view),target};}
 if(body.type==='seek'){
  if(Object.keys(body).some(k=>!['type','position','sourceId'].includes(k))||!Number.isFinite(body.position))throw Error('Choose a position in the song');
  if(!view.playback.seekable)throw Error('This song cannot be scrubbed from the phone.');
  if(view.source==='spotify'&&body.sourceId!==view.sourceId)throw Error('Spotify source changed. Use the current controls.');
  const position=Math.max(0,Math.min(view.playback.duration,Math.round(body.position)));
  return view.sourceId&&!view.bluetooth?{type:'seek',position,sourceId:view.sourceId}:{type:'seek',position};
 }
 if(view.source==='spotify'&&!['volume','mute'].includes(body.type)){
  if(Object.keys(body).some(k=>!['type','sourceId'].includes(k))||body.sourceId!==view.sourceId)throw Error('Spotify source changed. Use the current controls.');
  if(!view.playback.capabilities.includes(body.type))throw Error('This Spotify action is not available for the current track.');
  return {type:body.type,sourceId:view.sourceId};
 }
 if(body.type==='volume'){
  if(Object.keys(body).some(k=>!['type','value'].includes(k))||!Number.isFinite(body.value))throw Error('Choose a volume level');
  const current=view.playback.volume,value=Math.max(0,Math.min(view.volumeLimit,Math.round(body.value)));
  if(!Number.isFinite(current))throw Error('Volume is not available right now');
  return {type:'volume',value:Math.min(value,current+remoteLimits.volumeStep)};
 }
 if(body.type==='mute'){if(Object.keys(body).some(k=>!['type','value'].includes(k))||typeof body.value!=='boolean')throw Error('Choose mute or unmute');return {type:'mute',value:body.value};}
 if(Object.keys(body).length!==1)throw Error('Unexpected remote argument');
 return view.sourceId&&!view.bluetooth?{type:body.type,sourceId:view.sourceId}:{type:body.type};
}
