import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {settings,defaults,volumeDragLimits} from '../shared/settings.js';
import {validateRequest} from '../shared/device-manager.js';
import {release,releaseTitle} from '../shared/release.js';

test('the current release is LIKES and retains safe volume gestures',()=>{
 assert.equal(release.label,'GUI 3.30.10 · LIKES');assert.equal(releaseTitle(release),'Likes · GUI 3.30.10');
});
test('the restart button in the power dialog sends the confirmation the manager requires',()=>{
 // Owner, 2 December 2026: "bevestig het herstarten van deze tunebox werkt ook niet" (rejected since 3.22).
 assert.throws(()=>validateRequest({command:'reboot',args:{}}),/Confirm restarting this TuneBox/);
 assert.doesNotThrow(()=>validateRequest({command:'reboot',args:{confirmed:true}}));
 assert.match(readFileSync('src/PowerControls.jsx','utf8'),/updates\.action\('reboot',\{confirmed:true\}\)/);
});
test('the safe volume level defaults to 60 % and accepts only the offered choices',()=>{
 assert.equal(defaults.volumeDragLimit,60);assert.equal(settings({}).volumeDragLimit,60);
 for(const v of volumeDragLimits)assert.equal(settings({volumeDragLimit:v}).volumeDragLimit,v);
 for(const v of [0,59,101,'60',null])assert.equal(settings({volumeDragLimit:v}).volumeDragLimit,60);
 assert.ok(volumeDragLimits.includes(100),'No limit is a choice');
});
test('TouchVolume retains its drag safety boundary and configured limit',()=>{
 const src=readFileSync('src/TouchVolume.jsx','utf8');
 assert.match(src,/const ceiling = \(from\) => \(from > cap \? from : cap\);/);
 assert.match(src,/if \(g\.value > ceiling\(g\.startValue\)\) \{ g\.value = ceiling\(g\.startValue\);/);
 const shell=readFileSync('src/MusicShell.jsx','utf8');
 assert.match(shell,/dragLimit=\{prefs\.volumeDragLimit\?\?60\}/);assert.match(shell,/compact=\{wall&&page!=='playing'\}/);
});
test('when players/get reports no volume, the selected player\'s volume comes from the player list (3.26.1: also when the configured local id differs)',async()=>{
 const {LiveMusicService}=await import('../server/ma-service.js');
 const id='b8:27:eb:29:72:2b',player={player_id:id,name:'DAW TuneBox v1',type:'player',available:true,enabled:true,supported_features:['set_members','play_media','pause','power','enqueue','volume_mute']};
 const listed={...player,volume_level:22,supported_features:[...player.supported_features,'volume_set']};
 const transport={command:async name=>name==='players/all'?[listed]:[],snapshot:async()=>({player,queue:null,items:[]}),subscribe:()=>()=>{},close(){}};
 for(const configured of [id,'another-id']){
  const s=new LiveMusicService({url:'http://192.0.2.1:8095',token:'fixture-not-real',playerId:configured,controlEnabled:true,volumeLimit:40},{transport});
  s.playerId=id;s.status='connected';await s.refresh();
  assert.equal(s.playback.volume,configured===id?22:null,configured);assert.equal(s.playback.capabilities.includes('volume_set'),configured===id,configured);
  s.stop?.();
 }
 // A group never borrows a member's level this way.
 const src=readFileSync('server/ma-service.js','utf8');assert.match(src,/selectedRoom\?\.id===this\.localVolumeId/);
});
test('track radio stops on a tap: the current song stays and no radio source remains',()=>{
 const lib=readFileSync('server/music-library.js','utf8'),index=readFileSync('server/index.js','utf8'),radio=readFileSync('src/SongRadio.jsx','utf8');
 assert.match(lib,/async stopRadio\(mediaKey\)\{/);
 const quiet=lib.indexOf("await this.enqueue(seed.id,'replace_next',{confirmReplace:true});"),check=lib.indexOf('if(Array.isArray(after?.radio_source)&&after.radio_source.length){'),fallback=lib.indexOf("await this.enqueue(seed.id,'replace',{confirmReplace:true});");
 assert.ok(quiet>0&&quiet<check&&check<fallback,'quiet path first, restart without radio only when Music Assistant still keeps a radio source');
 assert.match(index,/app\.post\('\/api\/library\/radio\/stop',async\(q,r\)=>\{\n if\(!validDeviceRequest\(q\)\)/);
 assert.match(radio,/const tap=\(\)=>\{if\(pending\)return;if\(radioOn\)stop\(\);else start\(false\);\};/);
});
test('Now Playing look lives in one place (Display), next to the widget choice',()=>{
 const hub=readFileSync('src/SettingsHub.jsx','utf8');
 assert.equal(hub.split("tr('Now Playing look')").length-1,2,'one heading and its group label');
 const display=hub.indexOf("show('display')"),appearance=hub.indexOf("show('appearance')"),look=hub.indexOf("tr('Now Playing look')");
 assert.ok(display<look&&look<appearance);
 assert.match(hub,/\{draft\.prefs\.nowPlayingLook==='widgets'&&<><WidgetChooser title="Now Playing widgets"/);
});
test('Bluetooth texts speak of devices, and the wizard offers Close once a device is connected',()=>{
 const bt=readFileSync('src/BluetoothReceiver.jsx','utf8'),shell=readFileSync('src/WizardShell.jsx','utf8'),journeys=readFileSync('src/SetupJourneys.jsx','utf8');
 assert.doesNotMatch(bt,/tr\('[^']*(your phone|the phone|a phone for|this phone)[^']*'\)/i);
 assert.match(shell,/\{tr\(done\?'Close':'Finish later'\)\}/);assert.match(journeys,/done=\{connected\}/);
 const nl=JSON.parse(readFileSync('shared/locales/nl.json','utf8'));
 for(const key of ['Pair a device','How Bluetooth works','Slide volume freely up to','Above {level}% only step by step with +','Stop track radio'])assert.ok(nl[key]&&nl[key]!==key,key);
});
test('the cursor stays hidden over popups, and keyboards outside search use the skin colours',()=>{
 const css=readFileSync('src/release-3-26.css','utf8'),keyboard=readFileSync('src/release-3-20.css','utf8');
 assert.match(css,/html\[data-tunebox-kiosk="true"\] ::backdrop/);
 assert.match(keyboard,/\.fullscreen-keyboard\.search-keyboard\.hub-confirm::before\{/);
 assert.doesNotMatch(readFileSync('src/appliance-layout.css','utf8'),/overflow:hidden;background:#11171b;color:#f3f0e9\}/);
});
test('3.26.1: the running build is never offered as an update after a restart',()=>{
 const src=readFileSync('server/index.js','utf8');
 assert.match(src,/if\(status\.available&&\(status\.available\.release===release\.id\|\|running&&status\.available\.commit===running\)\)status=\{\.\.\.status,available:null/);
});
test('3.26.1: Bluetooth hides controls that do nothing there, names the device and looks up the cover',()=>{
 const shell=readFileSync('src/MusicShell.jsx','utf8'),index=readFileSync('server/index.js','utf8'),lib=readFileSync('server/music-library.js','utf8');
 for(const part of ["!bluetoothActive&&<SongRadio","{!wall&&hasMute&&<button\n          className=\"m2-mute\"","!bluetoothActive&&<LocalControl"])assert.ok(shell.includes(part),part);
 // 3.28.5: Keep playing left the footer (Settings → Playback); it can never appear for Bluetooth.
 assert.ok(!shell.includes('m2-keep-playing'));
 assert.match(shell,/translateFormat\('Playing from \{device\}',\{device:device\.name\}\)/);
 assert.match(index,/app\.get\('\/api\/library\/artwork-for'/);assert.match(index,/library&&bluetoothState\(\)\.active\?await library\.artworkFor\(/);
 assert.match(lib,/media_types:\['track'\],limit:8/);
});
test('3.26.1: popups outside the main screen get the skin colours; the volume limit marker uses skin tokens',()=>{
 const shell=readFileSync('src/MusicShell.jsx','utf8'),css=readFileSync('src/release-3-26.css','utf8');
 assert.match(shell,/root=document\.documentElement,vars=\{\.\.\.themeVariables\(theme\),'--panel':'var\(--surface\)'\}/);
 assert.doesNotMatch(css,/#e08a4f|#f0a066/);
});
test('a restart still prepares local audio before asking the manager, through the shared readiness flow',()=>{
 const server=readFileSync('server/index.js','utf8'),flow=readFileSync('server/device-preparation.js','utf8');
 // 3.30.9: still prepared first, but a failed pause or dim step no longer blocks restart or power off.
 assert.match(server,/try\{await prepareAudio\(\);\}catch\(e\)\{console\.warn[^\n]*\n\s*try\{await prepareInstall\(\);\}catch\(e\)\{console\.warn[^\n]*\n\s*return manage\(request\)/);
 assert.match(flow,/bluetooth\(\)\.active/);assert.match(flow,/bluetooth-stop/);
 assert.match(flow,/action:'leave'/);assert.match(flow,/action:'pause'/);
});
