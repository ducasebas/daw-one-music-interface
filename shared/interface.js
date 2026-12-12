import {powerAlert} from './power-status.js';
/** Shared navigation and attention rules for the physical music appliance. */
export const settingsSections = [
  ['playback','Playback','play',0],['audio','Sound','volume',14],
  ['measurement','Room measurement','speaker',23],['video','Video','film',16],
  ['display','Brightness','sun',15],['presence','Presence','rooms',19],
  ['appearance','Appearance','discover',1],['connections','Wi-Fi & network','wifi',13],
  ['system','System','settings',11],['sensors','Sensors','temperature',17],
  ['security','Security','lock',21],['updates','Updates','update',12],
  ['date','Date & time','clock',20],['language','Language','language',18],
  ['developer','Developer','settings',22],
  ['volume','Volume','volume',24],['sharing','Sharing','share',25],
  ['equalizer','Equalizer','volume',26],['speakers','Speakers','speaker',27],
  ['visualizer','Visualizer','volume',28],['sync','Synchronization','clock',29],
  ['standby','Screen rest','moon',30],['playingview','Now Playing','play',31],
  ['widgets','Widgets','discover',32],['music','Music Assistant','music',33],
  ['bluetooth','Bluetooth','bluetooth',34],['spotify','Spotify Connect','music',35],
  ['youtube','YouTube Music','film',36],['remote','Phone remote','rooms',37],
];
// 3.17.6: six tiles (owner's choice): Updates gets its own tile and the crowded System group becomes Device.
export const settingsGroups = [
  {id:'playback',title:'Playback',icon:'play',sections:['playback','volume','video','sharing']},
  {id:'audio',title:'Audio & DSP',icon:'volume',sections:['audio','measurement','speakers','equalizer','visualizer','sync']},
  {id:'display',title:'Display & skins',icon:'sun',sections:['display','standby','playingview','widgets','appearance','presence']},
  {id:'connections',title:'Connections',icon:'wifi',sections:['connections','music','bluetooth','spotify','youtube','remote']},
  {id:'updates',title:'Updates',icon:'update',sections:['updates']},
  {id:'system',title:'Device',icon:'settings',sections:['system','sensors','date','language','security','developer']},
];
export const settingsGroup = id => settingsGroups.find(g=>g.sections.includes(id));
/** Older desktop/workbench pages have 19 entries. New attention links open the
 * corresponding category there, while the wall interface keeps its full route. */
export function legacySettingsPage(index){
 if(Number.isInteger(index)&&index>=0&&index<=18)return index;
 const section=settingsSections.find(s=>s[3]===index),group=settingsGroup(section?.[0]);
 return ({playback:0,audio:14,display:15,connections:13,updates:12,system:11})[group?.id]??0;
}
/** One purpose per page. These are instructions for the setting, never live telemetry. */
export const settingsPageHints = {
 playback:'Choose how songs play and what happens when the queue ends.',
 volume:'Set volume gestures and limits for this TuneBox. Other rooms keep their own volume.',
 sharing:'Choose what the song-sharing QR code shows.',
 audio:'Choose the everyday sound here. Changes apply when you save.',
 equalizer:'Adjust individual frequency bands. Changes apply when you save.',
 speakers:'Add optional speaker details and a conservative volume ceiling.',
 measurement:'Measure your room with a USB microphone. The guided setup includes microphone calibration, a sweep, results and correction.',
 visualizer:'Choose the meters and their movement. These settings do not change the sound.',
 sync:'Align the picture and meters with your local sound. Audio timing stays unchanged.',
 video:'Choose artwork or video for the current song.',
 display:'Choose manual brightness or let the light sensor adjust it.',
 standby:'Choose when the display rests, what it shows and when it turns black. Music keeps playing.',
 playingview:'Choose the song view, visual effects and when the menu and player bars hide.',
 widgets:'Choose the widgets for Now Playing and screen rest.',
 appearance:'Choose the theme, colours and typeface.',
 presence:'Choose when the presence sensor wakes the display. It never starts music.',
 connections:'Connect TuneBox to your network. Music sources have their own pages.',
 music:'Connect to Music Assistant or set up a local server. Other sources can stay connected.',
 bluetooth:'Pair a phone and stream its music to TuneBox.',
 spotify:'Set up TuneBox as a Spotify Connect speaker.',
 youtube:'Connect your YouTube Music library through Music Assistant and set up video.',
 remote:'Pair a phone to control this TuneBox.',
 system:'Configure the physical button, restart or shut down, and manage device preferences.',
 sensors:'View device readings and set up power monitoring.',
 date:'Choose the local time zone and how the clock is displayed.',
 language:'Choose the interface language.',
 security:'Protect device settings with a PIN. Music and local volume remain available.',
 updates:'Check for software updates and choose when they install.',
 developer:'Technical controls and diagnostics. Change them only when you need them.',
};
export function settingsAttention(snapshot={},updates={},security={},now=Date.now()) {
  const items=[];
  if(updates.available)items.push({id:'update',section:'updates',title:'Update available',detail:updates.available.release,icon:'update'});
  if(updates.status==='error')items.push({id:'update-error',section:'updates',title:'Update needs attention',detail:updates.error||'Open Updates to retry.',icon:'alert'});
  if(security.enabled&&!security.unlocked)items.push({id:'unlock',section:'security',title:'Unlock settings',detail:'Your settings session has ended. Music remains available.',icon:'lock'});
  if(snapshot.onboardingRequired||updates.manager?.managed&&!updates.manager?.simulated&&updates.manager.setupComplete===false)items.push({id:'setup',section:'connections',title:'Complete setup',detail:'Add your connections, then finish or open an optional setup wizard.',icon:'wifi'});
  if(snapshot.mode==='music-assistant'&&(!snapshot.musicAssistant?.connected||!snapshot.playback?.connected))items.push({id:'music',section:'music',title:'Check Music Assistant',detail:'The music server or selected player is unavailable.',icon:'speaker'});
  if(snapshot.device?.faults?.length)items.push({id:'hardware',section:'sensors',title:'Hardware alert',detail:snapshot.device.faults.join(', '),icon:'alert'});
  const power=snapshot.hostTelemetry?.power,health=powerAlert(power,snapshot.preferences?.dashboard?.requiredWatts,now);
  if(health.severity==='warning')items.push({id:'power',section:'sensors',title:health.title,detail:'Open Sensors to review the measured supply and USB-C contract.',icon:'alert'});
  else if(power?.ina228?.status==='needs-setup')items.push({id:'power-setup',section:'sensors',title:'Finish power monitoring setup',detail:'Confirm the INA228 current path and voltage sense connection.',icon:'hardware'});
  else if([power?.ina228?.status,power?.pd?.status].includes('error'))items.push({id:'power-readings',section:'sensors',title:'Check power monitoring',detail:'Open Sensors to review the reader status.',icon:'hardware'});
  // Optional measurements are suggestions, never faults or mandatory calibration.
  if(snapshot.mode==='music-assistant'&&snapshot.preferences?.setupCompleted&&snapshot.setupStatus?.roomProfile===false)items.push({id:'room-setup',section:'measurement',title:'Set up room and speakers',detail:'Add room dimensions and speaker positions in Audio & DSP.',icon:'speaker'});
  if(snapshot.preferences?.audioEnabled&&snapshot.setupStatus?.audioConfigured===false)items.push({id:'audio',section:'visualizer',title:'Set up audio analysis',detail:'The PCM reader needs installation.',icon:'volume'});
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
