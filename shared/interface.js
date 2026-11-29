import {powerAlert} from './power-status.js';
/** Shared navigation and attention rules for the physical music appliance. */
export const settingsSections = [
  ['playback','Playback','play',0],['audio','Audio & DSP','volume',14],
  ['measurement','Room measurement','speaker',23],['video','Video','film',16],
  ['display','Display','sun',15],['presence','Presence','rooms',19],
  ['appearance','Appearance','discover',1],['connections','Connections','wifi',13],
  ['system','System','settings',11],['sensors','Sensors','temperature',17],
  ['security','Security','lock',21],['updates','Updates','update',12],
  ['date','Date & time','clock',20],['language','Language','language',18],
  ['developer','Developer','settings',22],
];
// 3.17.6: six tiles (owner's choice): Updates gets its own tile and the crowded System group becomes Device.
export const settingsGroups = [
  {id:'playback',title:'Playback',icon:'play',sections:['playback','video']},
  {id:'audio',title:'Audio & DSP',icon:'volume',sections:['audio','measurement']},
  {id:'display',title:'Display & skins',icon:'sun',sections:['display','appearance','presence']},
  {id:'connections',title:'Connections',icon:'wifi',sections:['connections']},
  {id:'updates',title:'Updates',icon:'update',sections:['updates']},
  {id:'system',title:'Device',icon:'settings',sections:['system','sensors','date','language','security','developer']},
];
export const settingsGroup = id => settingsGroups.find(g=>g.sections.includes(id));
export function settingsAttention(snapshot={},updates={},security={},now=Date.now()) {
  const items=[];
  if(updates.available)items.push({id:'update',section:'updates',title:'Update available',detail:updates.available.release,icon:'update'});
  if(updates.status==='error')items.push({id:'update-error',section:'updates',title:'Update needs attention',detail:updates.error||'Open Updates to retry.',icon:'alert'});
  if(security.enabled&&!security.unlocked)items.push({id:'unlock',section:'security',title:'Unlock settings',detail:'Your settings session has ended. Music remains available.',icon:'lock'});
  if(snapshot.onboardingRequired||updates.manager?.managed&&!updates.manager?.simulated&&updates.manager.setupComplete===false)items.push({id:'setup',section:'connections',title:'Complete setup',detail:'Add your connections, then finish or open an optional setup wizard.',icon:'wifi'});
  if(snapshot.mode==='music-assistant'&&(!snapshot.musicAssistant?.connected||!snapshot.playback?.connected))items.push({id:'music',section:'connections',title:'Check Music Assistant',detail:'The music server or selected player is unavailable.',icon:'speaker'});
  if(snapshot.device?.faults?.length)items.push({id:'hardware',section:'sensors',title:'Hardware alert',detail:snapshot.device.faults.join(', '),icon:'alert'});
  const power=snapshot.hostTelemetry?.power,health=powerAlert(power,snapshot.preferences?.dashboard?.requiredWatts,now);
  if(health.severity==='warning')items.push({id:'power',section:'sensors',title:health.title,detail:'Open Sensors to review the measured supply and USB-C contract.',icon:'alert'});
  else if(power?.ina228?.status==='needs-setup')items.push({id:'power-setup',section:'sensors',title:'Finish power monitoring setup',detail:'Confirm the INA228 current path and voltage sense connection.',icon:'hardware'});
  else if([power?.ina228?.status,power?.pd?.status].includes('error'))items.push({id:'power-readings',section:'sensors',title:'Check power monitoring',detail:'Open Sensors to review the reader status.',icon:'hardware'});
  // Optional measurements are suggestions, never faults or mandatory calibration.
  if(snapshot.mode==='music-assistant'&&snapshot.preferences?.setupCompleted&&snapshot.setupStatus?.roomProfile===false)items.push({id:'room-setup',section:'measurement',title:'Set up room and speakers',detail:'Add room dimensions and speaker positions in Audio & DSP.',icon:'speaker'});
  if(snapshot.preferences?.audioEnabled&&snapshot.setupStatus?.audioConfigured===false)items.push({id:'audio',section:'audio',title:'Set up audio analysis',detail:'The PCM reader needs installation.',icon:'volume'});
  return items;
}
export function relativeTime(timestamp,now=Date.now(),language='en') {
  const value=typeof timestamp==='number'?timestamp:Date.parse(timestamp);
  if(!Number.isFinite(value))return language==='nl'?'Nog niet gecontroleerd':'Not checked yet';
  const seconds=Math.max(0,(now-value)/1000);
  if(seconds<60)return language==='nl'?'Zojuist':'Just now';
  const unit=seconds<3600?'minute':seconds<86400?'hour':'day';
  return new Intl.RelativeTimeFormat(language==='nl'?'nl':'en',{numeric:'auto'}).format(-Math.round(seconds/({minute:60,hour:3600,day:86400}[unit])),unit);
}
