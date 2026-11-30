import {trackUpdate,updateNotification} from './update-notice.js';
import {release,releaseTitle} from './release.js';
import {powerAlert} from './power-status.js';
/** Wall display presentation contracts. Never grant actuator permissions. */
export const sleepModes = ['clock','widgets','sunset','glow','playing','black','vu','spectrum','bars'];
/** Backgrounds for the dark rest views (clock, widgets, sunset, now playing). Bundled photos are the owner's own, copyright free. */
export const restBackgrounds = ['black','art','gradient','fjord','lake','pines','own'];
export const restPhotos = Object.freeze({fjord:'/rest/fjord.jpg',lake:'/rest/lake.jpg',pines:'/rest/pines.jpg'});
export const backgroundModes = ['clock','widgets','sunset','playing'];
export function screenSettings(value = {}) {
  value = value && typeof value === 'object' ? value : {};
  const extended=value.extended===true;
  return {
    mode: sleepModes.includes(value.mode) ? value.mode : 'clock',
    background: restBackgrounds.includes(value.background) ? value.background : 'black',
    latitude: Number.isFinite(value.latitude) && Math.abs(value.latitude)<=90 ? value.latitude : null,
    longitude: Number.isFinite(value.longitude) && Math.abs(value.longitude)<=180 ? value.longitude : null,
    ...(extended?{extended:true,showDate:value.showDate!==false,showHint:value.showHint!==false,showNowPlaying:value.showNowPlaying!==false,leftColor:/^#[a-f0-9]{6}$/i.test(value.leftColor||'')?value.leftColor:'#c8a56c',rightColor:/^#[a-f0-9]{6}$/i.test(value.rightColor||'')?value.rightColor:'#c8a56c',meterReference:[-24,-20,-18,-16,-14].includes(value.meterReference)?value.meterReference:-18}:{}),
  };
}
export function wifiReading(network, offline=false) {
  if(offline) return {label:'Offline',level:null,simulated:false};
  const signal=network?.signal;
  const valid=network?.connected===true && Number.isFinite(signal) && signal>=0 && signal<=100;
  return {label:valid?`${Math.round(signal)}%`:network?.connected===false?'Wifi niet verbonden':'Signaal onbekend',
    level:valid?Math.round(signal):null,simulated:network?.simulated===true};
}
/** NOAA sunrise/sunset approximation; sunset for the location's local calendar date.
 * No location permission, network lookup or invented default location. Polar cases return null.
 */
export function sunsetAt(date,latitude,longitude) {
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)return null;
  const rad=Math.PI/180, day=Math.floor((Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(date.getFullYear(),0,0))/86400000);
  const t=day+(18-longitude/15)/24, m=.9856*t-3.289;
  const wrap=x=>(x%360+360)%360;
  const l=wrap(m+1.916*Math.sin(m*rad)+.020*Math.sin(2*m*rad)+282.634);
  let ra=wrap(Math.atan(.91764*Math.tan(l*rad))/rad);
  ra+=(Math.floor(l/90)*90-Math.floor(ra/90)*90);ra/=15;
  const sinDec=.39782*Math.sin(l*rad),cosDec=Math.cos(Math.asin(sinDec));
  const cosH=(Math.cos(90.833*rad)-sinDec*Math.sin(latitude*rad))/(cosDec*Math.cos(latitude*rad));
  if(!Number.isFinite(cosH)||cosH>1||cosH< -1)return null;
  const utc=Math.acos(cosH)/rad/15+ra-.06571*t-6.622-longitude/15;
  // Select the UTC day which makes the event fall near 18:00 local solar time.
  let hours=(utc%24+24)%24;
  hours+=24*Math.round(((18-longitude/15)-hours)/24);
  return new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())+hours*3600000);
}
export function wallNotifications(snapshot,updates,offline=false,now=Date.now(),updateMemory=trackUpdate({},updates,now)) {
  const simulated=snapshot.mode==='simulation';
  const power=powerAlert(offline?null:snapshot.hostTelemetry?.power,snapshot.preferences?.dashboard?.requiredWatts,now);
  // One power notice: a drop below the best contract seen is only worth telling while it is also below 90 W.
  const drop=!offline&&power.severity==='warning'&&snapshot.powerHistory?.drop;
  const faults=snapshot.device?.faults||[];
  return [
    {id:'status',icon:'status',title:'Systeemrapport',detail:offline?'Backend offline · status niet actueel':`${snapshot.device?.mode||'onbekend'} · ${snapshot.musicAssistant?.connected?'Music Assistant verbonden':simulated?'gesimuleerde muziek':'Music Assistant niet verbonden'}`,action:'status'},
    // Update notices follow their condition: offer → progress → outcome, and vanish when resolved.
    updateNotification(updateMemory,updates,offline),
    {id:'hardware',icon:'alert',title:'Hardware alert',detail:faults.length?faults.join(', '):power.severity==='unknown'?'PD contract unavailable. Open Sensors to check power monitoring.':drop?(drop.capped3A?'The supply now offers {now} W; this TuneBox had {best} W before. Every profile is limited to 3 A: usually the charger does not recognise the cable as 5 A, or it shares power with another port. Use the 100 W port with nothing else connected, re-plug the cable at the charger, then run power setup again.':'The supply now offers {now} W; this TuneBox had {best} W before. Run power setup again, or check the charger and cable.'):power.title,...(drop&&!faults.length?{params:{now:drop.nowWatts,best:drop.bestWatts}}:{}),attention:faults.length>0||power.severity!=='ok',simulated,action:'sensors'},
    // After a reboot TuneBox left its multiroom group by itself; the owner regroups by hand.
    !offline&&unexpectedRestartNotice(snapshot),
    !offline&&snapshot.roomsReset&&{id:'rooms-reset',icon:'rooms',title:'Multiroom switched off after restart',detail:'For stability this TuneBox left its room group and controls its own speaker again. Group the rooms again in Rooms if you want.',attention:true,action:'rooms'},
    {id:'whatsnew',icon:'discover',title:'What’s new',detail:`${releaseTitle(release)} · ${release.notes}`},
    {id:'tutorial',icon:'tutorial',title:'Tutorial',detail:'Choose a track to play. Settings are grouped by topic; scroll for related options. Screen rest keeps music playing. Tap once to wake.'},
  ].filter(Boolean);
}
/**
 * 3.18: the previous run ended without a clean stop (power loss, or a hang that the watchdog reset). The tray keeps it
 * until it is dismissed on this screen (`dismissedAt` matches the notice time) or the notice expires on the device.
 */
export function unexpectedRestartNotice(snapshot,dismissedAt=null){
  const n=snapshot?.unexpectedRestart;if(!n||typeof n.at!=='string'||n.at===dismissedAt)return null;
  const clock=snapshot.preferences?.clock||{};let time=null;
  try{if(n.lastSeen)time=new Intl.DateTimeFormat('en-GB',{timeZone:clock.timeZone||'Europe/Amsterdam',hour:'2-digit',minute:'2-digit',day:'numeric',month:'short',hour12:clock.hour12===true}).format(new Date(n.lastSeen));}catch{}
  const detail=n.reason==='watchdog'?(time?'TuneBox stopped responding and restarted itself. Last running around {time}. This can come from the SD card.':'TuneBox stopped responding and restarted itself. This can come from the SD card.')
   :n.reason==='power'?(time?'The power was interrupted. Last running around {time}. Check the power supply and its connections.':'The power was interrupted. Check the power supply and its connections.')
   :(time?'TuneBox did not shut down normally. Last running around {time}.':'TuneBox did not shut down normally.');
  return {id:'unexpected-restart',icon:'alert',title:'TuneBox restarted unexpectedly',detail,...(time?{params:{time}}:{}),attention:true,dismissible:true,at:n.at};
}
