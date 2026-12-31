import {powerMonitoring,powerResponse} from './power-telemetry.mjs';
import {initializeStartingSound} from './starting-sound.mjs';
import {playbackHardwareIdle} from './audio-idle.mjs';
import {existsSync,readFileSync,writeFileSync,renameSync,chmodSync,rmSync} from 'node:fs';
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {updateSettings} from '../../shared/update-settings.js';
import {canUpdate} from '../ota/policy.mjs';
import {AutomaticDsp} from './automatic-dsp.mjs';
import {syncController} from './sync.mjs';
import {MusicAssistantTransport} from '../../server/ma-transport.js';
import {atomicJson,readJson,boundedJson} from './io.mjs';
import {powerController} from './power.mjs';
import {networkController,networkStatus as readNetworkStatus,assertConnectionChange} from './network.mjs';
import {clockController} from './clock.mjs';
import {sshController} from './ssh.mjs';
import {measurementController} from './measurement.mjs';
import {localMaController} from './local-ma.mjs';
import {dspController} from './dsp.mjs';
import {outputVolumeController,outputRollbackCompatible} from './output-volume.mjs';
import {savedVolumeLimit} from '../../shared/volume.js';
import {environmentValue,musicToken} from './music-credentials.mjs';
import {bluetoothController} from './bluetooth.mjs';
import {spotifyController} from './spotify.mjs';
import {softwareStatus} from './source-software.mjs';
import {withUpdateLock} from './update-lock.mjs';
const exec=promisify(execFile);
const configPath='/etc/daw-one-updater/config.json',base='/var/lib/daw-one-updater';
const compatibleOutput=previous=>outputRollbackCompatible(readJson('/var/lib/daw-one-state/output-volume.json',{}),previous);
const run=async(command,args,options={})=>(await exec(command,args,{timeout:15000,maxBuffer:32768,env:{...process.env,LC_ALL:"C"},...options})).stdout;
async function idle(){return canUpdate(await boundedJson(await fetch('http://127.0.0.1:3001/api/state',{signal:AbortSignal.timeout(3000)})));}
export function setEnvironment(text,values){
 let output=text;for(const [key,value] of Object.entries(values)){if(!/^[A-Z_]+$/.test(key)||/[\r\n\0"'\\]/.test(value))throw Error('Invalid configuration value');const line=key+'='+value;const pattern=new RegExp('^'+key+'=.*$','m');output=pattern.test(output)?output.replace(pattern,()=>line):output.trimEnd()+'\n'+line+'\n';}return output;
}
export async function networkStatus(){return readNetworkStatus({run});}
async function connectionChange(args,kind='network'){const state=await boundedJson(await fetch('http://127.0.0.1:3001/api/state',{signal:AbortSignal.timeout(3000)}));assertConnectionChange(state,{confirmed:args.confirmed===true,kind});}
async function musicProbe(args){
 const token=connectionToken(args);const client=new MusicAssistantTransport({url:args.url,token});
 try{const info=await client.connect();const players=await client.command('players/all',{}, {maxItems:100});return {serverVersion:info.server_version,players:players.map(p=>({id:p.player_id,name:String(p.name||p.player_id).slice(0,120),available:p.available===true})).slice(0,100)};}catch{throw Error('Music Assistant connection/authentication failed; check the local address and token');}finally{client.close();}
}
function existingToken(){try{return readFileSync('/etc/daw-one/music-assistant.token','utf8').trim();}catch{return '';}}
function connectionToken(args){let text='';for(const path of ['/etc/daw-one.env','/etc/daw-one/connection.env']){try{text+='\n'+readFileSync(path,'utf8');}catch{}}return musicToken({...args,currentUrl:environmentValue(text,'MA_URL'),storedToken:existingToken()});}
async function trigger(action){
 if((await run('/usr/bin/systemctl',['is-active','daw-one-update.service']).catch(()=>'' )).trim()==='active'||existsSync(base+'/request.json'))throw Error('Update action already queued or running');
 if(!existsSync('/etc/daw-one-updater/public.pem'))throw Error('No pinned project signing key; configure OTA first');
 atomicJson(base+'/request.json',{action});
 try{await run('/usr/bin/systemctl',['start','--no-block','daw-one-update.service']);}catch{rmSync(base+'/request.json',{force:true});throw Error('Update service unavailable; rerun the OTA installer');}return {queued:true};
}
export function rootAdapter(){const powerReader=powerMonitoring({run,context:()=>localState(),hardwareIdle:playbackHardwareIdle});const power=powerController({run}),network=networkController({run}),clock=clockController({run}),ssh=sshController({run}),dsp=dspController({run}),localMa=localMaController({run}),measurement=measurementController({run}),bluetooth=bluetoothController({run,hardwareIdle:playbackHardwareIdle});
 const localState=async()=>boundedJson(await fetch('http://127.0.0.1:3001/api/state',{signal:AbortSignal.timeout(3000)}));
 const outputVolume=outputVolumeController({run,limit:async()=>savedVolumeLimit(readJson('/var/lib/daw-one-state/preferences.json',{}),40)});
 const spotify=spotifyController({run,volume:outputVolume,hardwareIdle:playbackHardwareIdle});
 const automatic=new AutomaticDsp({dsp,context:async()=>{const s=await localState();return {ready:!s.spotify?.active&&!s.spotify?.preferred&&s.device?.mode==='ready'&&!s.device?.faults?.length&&!s.activity?.roomMeasurement&&!s.activity?.syncCalibration&&!s.activity?.roomControl&&!existsSync('/var/lib/daw-one-manager/standby.json')&&(s.bluetooth?.active||s.mode!=='music-assistant'||s.localAudio?.available===true),playing:s.localAudio?.playing===true,selectedLocal:s.localAudio?.ready===true,bluetooth:s.bluetooth?.active===true,trackKey:s.localAudio?.trackKey||null,genres:s.localAudio?.genres||[]};}});
 atomicJson('/run/daw-one-dsp/status.json',automatic.publicStatus(),0o644);
 const sync=syncController({run,context:async()=>boundedJson(await fetch('http://127.0.0.1:3001/api/sync/context',{signal:AbortSignal.timeout(3000)}))});
 // 3.30.9: before a restart or power off, stop calibration, Spotify and Bluetooth where possible. A failure here
 // (for example a DSP restore refused in standby) is logged and never blocks the power action.
 const stopForPower=async()=>{
  for(const [name,step] of [['calibration',async()=>{if((await sync.status()).running)await sync.stop();}],['measurement',async()=>{if((await measurement.status()).running)await measurement.stop();}],['Spotify',async()=>{if(spotify.active())await spotify.stop({restartPlayers:false});}],['Bluetooth',async()=>{if(bluetooth.active())await bluetooth.stop({restartPlayers:false});}]])
   try{await step();}catch(e){console.warn(`Power action continues; stopping ${name} failed: ${String(e?.message||e).slice(0,160)}`);}
 };
 const adapter={
 async status(){
  const config=readJson(configPath,{}),installed=readJson(base+'/installed.json',{}),setup=readJson('/var/lib/daw-one-manager/setup.json',{});
  return {spotify:await spotify.status(),powerMonitoring:powerResponse(powerReader.status()),automaticDsp:automatic.publicStatus(),managed:true,simulated:false,configured:existsSync('/etc/daw-one-updater/public.pem')&&['preview','stable'].includes(config.channel),channel:config.channel||null,policy:updateSettings(config.policy||{}),current:installed.commit||null,previousAvailable:typeof installed.previous==='string'&&existsSync(installed.previous)&&compatibleOutput(installed.previous),setupComplete:setup.complete===true,networkSupported:existsSync('/usr/bin/nmcli'),audioTestSupported:existsSync('/usr/bin/aplay'),progressDisplay:true,appliance:readJson('/var/lib/daw-one-manager/appliance.json',null),powerOffSupported:power.supported(),rebootSupported:power.rebootSupported(),restartServiceSupported:true,powerOffQueued:power.queued};
 },
 async perform(command,args){
  // An unrelated setup/MA/group job or shutdown request cannot take away a local mute.
  if(command==='output-level')return outputVolume.get();
  if(command==='output-start')return outputVolume.restore();
  if(command==='output-volume')return outputVolume.set(args);
  if(command==='spotify-status')return spotify.status();
  if(command==='spotify-stop')return spotify.stop({preserveSelection:args.preserve===true,restartPlayers:args.boot!==true});
  if(command.startsWith('spotify-')){
   if((await sync.status()).running||(await measurement.status()).running)throw Error('Finish the running audio measurement first.');
   if(command==='spotify-configure')return spotify.configure(args);
   if(command==='spotify-import'){if(!await idle())throw Error('Pause music before installing Spotify software.');return spotify.import(args);}
   if(command==='spotify-start'){if(bluetooth.active()||softwareStatus().busy)throw Error('Finish the active source or software setup first.');return spotify.start({boot:args.boot===true});}
  }
  if(spotify.active()&&['bluetooth-start','save-music','measurement-start','sync-start','local-ma-install','erase-setup'].includes(command))throw Error('Switch away from Spotify before changing the audio setup.');
  if(softwareStatus().busy&&!['network','clock','dsp','local-ma-status','power-status','sync-status','measurement-status'].includes(command))throw Error('Wait for source software setup to finish.');
  if(command==='rollback'&&!compatibleOutput(readJson(base+'/installed.json',{}).previous))throw Error('The previous software has no local amplifier volume control. Install a compatible version instead.');
  if(power.queued)throw Error('Power off already queued');
  if(command==='power-status')return powerResponse(powerReader.status());
  if(command==='power-config')return powerResponse(await powerReader.configure(args.settings));
  if(['power-request-100w','power-request-20v','power-discover-20v','power-request-max20v'].includes(command)){if(bluetooth.active()||(await measurement.status()).running||(await sync.status()).running)throw Error('Finish other audio activity before power setup');return powerResponse(await (command==='power-discover-20v'?powerReader.discover():command==='power-request-max20v'?powerReader.requestMaximum20V(args):command==='power-request-100w'?powerReader.request100W(args):powerReader.request20V(args)));}
  if(command==='rollback'&&automatic.state.settings.enabled)throw Error('Switch automatic sound to Manual before rolling back');
  if(command==='sync-status')return sync.status();
  if(command==='sync-stop')return sync.stop();
  if(command==='sync-start'){if(bluetooth.active()||(await measurement.status()).running)throw Error('Finish other audio activity before synchronization');return sync.start(args);}
  if(command==='dsp-initialize')return initializeStartingSound({dsp,preference:(await localState()).preferences?.speakers?.voicing,blocked:automatic.state.settings.enabled||existsSync('/var/lib/daw-one-manager/standby.json')||(await sync.status()).running||(await measurement.status()).running});
  if(command==='dsp-auto-status')return automatic.status();
  if(command==='dsp-auto-config'){if((await sync.status()).running||(await measurement.status()).running)throw Error('Finish microphone capture before changing automatic sound');const value=await automatic.configure(args.settings);if(!args.settings.enabled&&!existsSync('/var/lib/daw-one-manager/starting-sound.json'))atomicJson('/var/lib/daw-one-manager/starting-sound.json',{status:'manual-selected',at:new Date().toISOString()});return value;}
  if(command==='dsp-auto-update'){if((await sync.status()).running||(await measurement.status()).running)return {...automatic.publicStatus(),deferred:true};return automatic.update();}
  if(['dsp-set','measurement-start','measurement-apply','measurement-undo'].includes(command)&&automatic.state.settings.enabled)throw Error('Switch automatic sound to Manual before changing the baseline or measuring the room');
  if(['dsp-set','measurement-start','measurement-apply','measurement-undo','bluetooth-start','save-music','erase-setup'].includes(command)&&(await sync.status()).running)throw Error('Finish synchronization before changing the audio path');
  if(bluetooth.active()&&['dsp-set','local-standby','local-volume','measurement-start','measurement-apply','measurement-undo','save-music','erase-setup'].includes(command))throw Error('Switch back to Music Assistant before changing this audio setup');
  if(['dsp-set','local-standby','measurement-apply','measurement-undo','local-ma-install'].includes(command)&&(await measurement.status()).running)throw Error('Stop the room measurement before changing audio hardware or installing a server');
  // 3.30.9 (owner, 31 December 2026: "afsluiten/rebooten moet altijd werken"): restart and power off never wait for
  // Music Assistant, playback, local standby, a DSP restore or PD setup. The interface pauses playback first where it
  // can; both helpers stop this TuneBox's own player before systemd shuts down. Stopping sources is best effort.
  if(command==='reboot'){await stopForPower();return power.reboot();}
  if(command==='restart-service')return power.restartService();
  if(command==='power-off'){await stopForPower();return power.queue();}
  if(command.startsWith('bluetooth-')){
   if((await measurement.status()).running)throw Error('Finish the microphone measurement before switching sources');
   if(command==='bluetooth-stop'){await outputVolume.set({value:0});return bluetooth.stop();}
   if(command==='bluetooth-pair')return bluetooth.pair();
   if(command==='bluetooth-media')return bluetooth.media(args.action);
   if(command==='bluetooth-close-pairing'){await bluetooth.closePairing();return {closed:true};}
   if(command==='bluetooth-confirm')return bluetooth.confirm(args);
   if(command==='bluetooth-forget')return bluetooth.device('forget',args.address);
   if(command==='bluetooth-disconnect')return bluetooth.device('disconnect',args.address);
   const state=await localState(),limit=state.musicAssistant?.volumeLimit??(state.preferences?.prefs?.volumeLimitConfigured===true?state.preferences.maxVolume:Math.min(40,state.preferences?.maxVolume??40));
   if(!Number.isInteger(limit)||limit<0||limit>100)throw Error('Read the saved TuneBox volume limit first');
   if(command==='bluetooth-volume'){if(readJson('/var/lib/daw-one-manager/bluetooth-restore.json',{}).sessionId!==args.sessionId)throw Error('Bluetooth source changed; adjust the current volume again');return outputVolume.set({value:args.value});}
   if(command==='bluetooth-start'){if(!['ready','standby'].includes(state.device?.mode)||!Array.isArray(state.device.faults)||state.device.faults.length||state.mode==='music-assistant'&&state.musicAssistant?.connected===true&&state.activity?.localIndependent!==true)throw Error('Leave only TuneBox from its group and finish device operations before switching sources.');await outputVolume.set({value:0});return bluetooth.start(100,{fixedOutput:true});}
  }
  if(command==='policy'){const config=readJson(configPath,{});atomicJson(configPath,{...config,policy:args});return {saved:true,policy:args};}
  if(['check','install','rollback'].includes(command)){
   if(command==='rollback'&&!await idle())throw Error('Stop playback and clear faults before rollback');
   // 3.30.11: older software only knows the digital volume; never leave it a lowered Analog Gain.
   if(command!=='check')await outputVolume.neutral();
   return trigger(command);
  }
  if(command==='measurement-status')return measurement.status();
  if(command==='measurement-start'){const state=await boundedJson(await fetch('http://127.0.0.1:3001/api/state',{signal:AbortSignal.timeout(3000)}));if(!canUpdate(state)||state.activity?.localIndependent!==true)throw Error('Pause playback and remove TuneBox from its group before the audible room measurement');return measurement.start(args);}
  if(command==='measurement-apply')return measurement.apply(args.target);
  if(command==='measurement-undo')return measurement.undo();
  if(command==='measurement-stop')return measurement.stop();
  if(command==='music-player-server'){
   if(spotify.active()||bluetooth.active()||(await sync.status()).running||(await measurement.status()).running||!playbackHardwareIdle())throw Error('Pause the local source and finish audio measurements before reconnecting this player.');
   const state=await localState();if(state.mode==='music-assistant'&&state.musicAssistant?.connected===true&&state.activity?.localIndependent!==true)throw Error('Leave only TuneBox from its group before reconnecting it.');
   await outputVolume.set({value:0});
   const result=await run('/usr/bin/python3',['/usr/local/lib/daw-one-control/deploy/sources/music-player.py',new URL(args.url).hostname],{timeout:30000});
   try{const value=JSON.parse(result);if(!/^([a-f0-9]{2}:){5}[a-f0-9]{2}$/.test(value.playerId)||value.reconnected!==true)throw Error();return value;}catch{throw Error('Local player reconnection could not be confirmed.');}
  }
  if(command==='local-ma-status')return localMa.status();
  if(command==='local-ma-install'){if(!await idle())throw Error('Stop playback before installing a local server');return localMa.install();}
  if(command==='network')return networkStatus();
  if(command==='wifi-scan')return network.scan(args.interface);
  if(command==='hotspot-start'){await connectionChange(args);return network.hotspot(args);}
  if(command==='hotspot-stop')return network.stop();
  if(command==='clock')return clock.get();
  if(command==='clock-set')return clock.set(args);
  if(command==='ssh-status')return ssh.get();
  if(command==='ssh-set')return ssh.set(args.enabled);
  if(command==='dsp')return dsp.get();
  if(command==='local-standby')return dsp.standby(args.enabled);
  if(command==='local-volume')return dsp.localVolume(args.step);
  if(command==='dsp-set')return dsp.set(args.controls);
  if(command==='erase-setup'){
   if(!await idle())throw Error('Stop playback before erasing setup');if((await measurement.status()).running)throw Error('Stop the room measurement before erasing setup');if(automatic.state.settings.enabled)await automatic.configure({...automatic.state.settings,enabled:false});for(const path of ['/var/lib/daw-one-measurement/status.json','/var/lib/daw-one-measurement/request.json','/var/lib/daw-one-measurement/baseline.json'])rmSync(path,{force:true});
   const previous=existsSync('/etc/daw-one/connection.env')?readFileSync('/etc/daw-one/connection.env','utf8'):'';
   const clean=setEnvironment(previous,{DAW_PLAYBACK_MODE:'simulation',MA_URL:'',MA_TOKEN:'',MA_TOKEN_FILE:'',MA_PLAYER_ID:'',MA_ALLOW_CONTROL:'false'});
   if(existsSync('/etc/daw-one.env'))writeFileSync('/etc/daw-one.env',setEnvironment(readFileSync('/etc/daw-one.env','utf8'),{DAW_PLAYBACK_MODE:'simulation',MA_URL:'',MA_TOKEN:'',MA_TOKEN_FILE:'',MA_PLAYER_ID:'',MA_ALLOW_CONTROL:'false'}),{mode:0o640});
   writeFileSync('/etc/daw-one/connection.env',clean,{mode:0o640});await run('/usr/bin/chown',['root:dawone','/etc/daw-one/connection.env']);rmSync('/etc/daw-one/music-assistant.token',{force:true});
   await spotify.clearSetup();
   rmSync('/var/lib/daw-one-manager/starting-sound.json',{force:true});atomicJson('/var/lib/daw-one-manager/setup.json',{complete:false});setTimeout(()=>run('/usr/bin/systemctl',['restart','--no-block','daw-one.service']).catch(()=>{}),1200);return {erased:true,restarting:true};
  }
  if(command==='wifi'){
   await connectionChange(args);return network.connect(args);
  }
  if(command==='probe-music')return musicProbe(args);
  if(command==='save-music'){
   await connectionChange(args,'music');
   const result=await musicProbe(args);if(!result.players.some(p=>p.id===args.playerId&&p.available))throw Error('Select an available Music Assistant player');
   // Credentials are stored only in the root-managed file, never returned to the browser.
   const token=connectionToken(args);
   if(token){writeFileSync('/etc/daw-one/music-assistant.token.tmp',token+'\n',{mode:0o640});await run('/usr/bin/chown',['root:dawcontrol','/etc/daw-one/music-assistant.token.tmp']);chmodSync('/etc/daw-one/music-assistant.token.tmp',0o640);renameSync('/etc/daw-one/music-assistant.token.tmp','/etc/daw-one/music-assistant.token');}else rmSync('/etc/daw-one/music-assistant.token',{force:true});
   const previous=existsSync('/etc/daw-one/connection.env')?readFileSync('/etc/daw-one/connection.env','utf8'):'';
   const value=setEnvironment(previous,{DAW_PLAYBACK_MODE:'music-assistant',MA_URL:args.url,MA_TOKEN:'',MA_TOKEN_FILE:token?'/etc/daw-one/music-assistant.token':'',MA_PLAYER_ID:args.playerId,MA_ALLOW_CONTROL:String(args.allowControl),MA_VOLUME_LIMIT:'40'});
   writeFileSync('/etc/daw-one/connection.env.tmp',value,{mode:0o640});await run('/usr/bin/chown',['root:dawone','/etc/daw-one/connection.env.tmp']);renameSync('/etc/daw-one/connection.env.tmp','/etc/daw-one/connection.env');
   setTimeout(()=>run('/usr/bin/systemctl',['restart','--no-block','daw-one.service']).catch(()=>{}),750);
   return {saved:true,restarting:true};
  }
  if(command==='audio-test'){
   if(!await idle())throw Error('Stop playback before the headphone test');
   const devices=await run('/usr/bin/aplay',['-L']);if(!devices.includes('CARD=Headphones')||!(/bcm2835.*Headphones/i.test(readFileSync('/proc/asound/cards','utf8'))))throw Error('Pi headphone output not detected; HAT outputs are blocked');
   await run('/usr/sbin/runuser',['-u','dawaudiotest','--','/usr/bin/aplay','-q','-D',args.device,'/usr/share/sounds/alsa/Front_Center.wav'],{timeout:7000}).catch(()=>{throw Error('Headphone test failed or output is busy; Squeezelite was not stopped');});
   return {played:true,simulated:false};
  }
  if(command==='complete-setup'){atomicJson('/var/lib/daw-one-manager/setup.json',{complete:true,completedAt:new Date().toISOString()});return {saved:true};}
  throw Error('Unsupported action');
 }
};return {status:()=>adapter.status(),perform:(command,args)=>['power-config','power-request-100w','power-request-20v','power-discover-20v','power-request-max20v','bluetooth-start','spotify-start','spotify-stop','spotify-configure','spotify-import','music-player-server','measurement-start','sync-start','dsp-initialize','dsp-auto-config','dsp-auto-update'].includes(command)?withUpdateLock(()=>adapter.perform(command,args)):adapter.perform(command,args)};}
