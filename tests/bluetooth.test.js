import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {validateRequest} from '../shared/device-manager.js';
import {bluetoothGainChanges} from '../shared/bluetooth.js';
import {bluetoothController} from '../deploy/manager/bluetooth.mjs';
import {bluetoothState} from '../server/bluetooth-state.js';
import {canUpdate} from '../deploy/ota/policy.mjs';
import {audioArguments,approvedPhones} from '../deploy/bluetooth/audio.mjs';
const gains=()=>[{id:2,name:'Channel Left Gain',type:'INTEGER',min:-110,max:0,value:-6},{id:3,name:'Channel Right Gain',type:'INTEGER',min:-110,max:0,value:-6}];
test('receiver never starts with an empty or wildcard MAC list and plays only approved peers',()=>{
 assert.equal(audioArguments([]),null);assert.equal(audioArguments(['00:00:00:00:00:00','FF:FF:FF:FF:FF:FF','--pcm=other']),null);
 const args=audioArguments(['AA:BB:CC:DD:EE:FF','AA:BB:CC:DD:EE:FF']);assert.deepEqual(args.slice(-1),['AA:BB:CC:DD:EE:FF']);assert.ok(args.includes('--volume=none'),'TuneBox is the only volume control (3.26)');assert.ok(args.includes('--pcm=plughw:CARD=LouderRaspberry,DEV=0'));assert.deepEqual(approvedPhones({}),[]);
});
function fixture(){
 const files=new Map([['config',{verified:true,output:'plughw:CARD=LouderRaspberry,DEV=0'}]]),calls=[],controls=gains();let failRestore=false;
 const dsp={get:async()=>({supported:true,controls,faults:[]}),set:async changes=>{calls.push(['gain',...changes.map(c=>c.value)]);if(failRestore&&changes.every(c=>c.value===-6))throw Error('Unavailable');for(const c of changes)controls.find(v=>v.id===c.id).value=c.value;}};
 const bt=bluetoothController({directory:'/runtime',journal:'journal',configuration:'config',read:(p,f)=>files.get(p)??f,write:(p,v)=>files.set(p,structuredClone(v)),remove:p=>files.delete(p),run:async(p,a)=>{calls.push([p,...a]);return a[0]==='is-active'&&a[1]==='tunebox-player.service'?'active':'';},dsp});
 return {bt,files,calls,controls,failRestore:()=>{failRestore=true;}};
}
test('Bluetooth starts muted before stopping the local player and retains EQ headroom',async()=>{
 const f=fixture();await f.bt.start(40);const saved=f.files.get('journal');assert.equal(f.files.get('/runtime/source.json').active,true);assert.deepEqual(f.calls.find(c=>c[0]==='gain'),['gain',-110,-110]);
 assert.ok(f.calls.findIndex(c=>c[0]==='gain')<f.calls.findIndex(c=>c.includes('stop')));
 assert.deepEqual(saved.units,['tunebox-player.service']);assert.ok(!JSON.stringify(f.calls).includes('Rivo'));
 await f.bt.volume(40,40,saved.sessionId);assert.deepEqual(f.controls.map(c=>c.value),[-42,-42]);
 await assert.rejects(f.bt.volume(41,40,saved.sessionId));await assert.rejects(f.bt.volume(10,40,'old-source'));
 await f.bt.stop();assert.deepEqual(f.controls.map(c=>c.value),[-6,-6]);assert.equal(f.files.has('journal'),false);assert.ok(f.calls.some(c=>c[0]==='/usr/bin/systemctl'&&c[1]==='start'&&c[2]==='tunebox-player.service'));
});
test('Bluetooth failed restore preserves the journal and cannot reopen Squeezelite',async()=>{
 const f=fixture();await f.bt.start(40);f.calls.length=0;f.failRestore();await assert.rejects(f.bt.stop());assert.ok(f.files.has('journal'));assert.equal(f.calls.some(c=>c[1]==='start'&&c[2]==='tunebox-player.service'),false);
});
test('Bluetooth pairing accepts only an unexpired matching request and bounded arguments',async()=>{
 const f=fixture();await assert.rejects(f.bt.pair());await f.bt.start(40);
 f.files.set('/runtime/pairing.json',{nonce:'a'.repeat(32),expiresAt:Date.now()+1000});await assert.rejects(f.bt.confirm({nonce:'b'.repeat(32),accept:true}));await f.bt.confirm({nonce:'a'.repeat(32),accept:false});assert.equal(f.files.get('/runtime/decision.json').accept,false);
 for(const input of [{command:'bluetooth-start',args:{confirmed:false}},{command:'bluetooth-forget',args:{address:'00:11:22:33:44:55',confirmed:false}},{command:'bluetooth-disconnect',args:{address:'; rm -rf /'}},{command:'bluetooth-confirm',args:{nonce:'x',accept:true}},{command:'bluetooth-volume',args:{value:100,sessionId:'old'}}])assert.throws(()=>validateRequest(input));
 assert.throws(()=>bluetoothGainChanges(gains(),gains(),100,40));
});
test('Bluetooth telemetry expires without implicitly switching or exposing raw BlueZ fields',()=>{
 const dir=mkdtempSync(join(tmpdir(),'tunebox-bluetooth-'));try{
  writeFileSync(join(dir,'config'),JSON.stringify({verified:true}));writeFileSync(join(dir,'source.json'),JSON.stringify({active:true,volume:0,limit:40}));
  writeFileSync(join(dir,'telemetry.json'),JSON.stringify({available:true,observedAt:100,devices:[{address:'AA:BB:CC:DD:EE:FF',name:'Phone\u0000',connected:true,token:'private'}]}));
  const fresh=bluetoothState({directory:dir,configuration:join(dir,'config'),now:100});assert.equal(fresh.devices[0].name,'Phone');assert.equal(JSON.stringify(fresh).includes('private'),false);
  const stale=bluetoothState({directory:dir,configuration:join(dir,'config'),now:11000});assert.equal(stale.active,true);assert.equal(stale.available,false);assert.deepEqual(stale.devices,[]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('OTA does not interrupt a selected Bluetooth source, including a paused phone',()=>{
 const s={mode:'simulation',device:{mode:'ready',faults:[],amplifierEnabled:false},playback:{playing:false},activity:{bluetoothActive:true}};assert.equal(canUpdate(s),false);s.activity.bluetoothActive=false;assert.equal(canUpdate(s),true);
});
test('Bluetooth link quality comes from the negotiated codec, never a guess; stability counts real drop-outs',async()=>{
 const {bluetoothLinkQuality,bluetoothStability}=await import('../shared/bluetooth.js');
 // A2DP reference values: SBC joint stereo, 16 blocks, 8 subbands.
 assert.deepEqual(bluetoothLinkQuality({codec:0,configuration:[0x21,0x15,2,53]}),{codec:'SBC',kbps:328,sampleRate:44100,lossy:true,bitpool:53});
 assert.equal(bluetoothLinkQuality({codec:0,configuration:[0x11,0x15,2,51]}).kbps,345);
 assert.equal(bluetoothLinkQuality({codec:2,configuration:[0x80,0x01,0x8C,0x83,0xE8,0x00]}).kbps,256);
 assert.equal(bluetoothLinkQuality(null),null);assert.equal(bluetoothLinkQuality({codec:0,configuration:[0x21,0x15,2,0]}).kbps,null);
 assert.equal(bluetoothStability({connectedSeconds:600,dropsLastHour:0}),'stable');assert.equal(bluetoothStability({connectedSeconds:20,dropsLastHour:0}),'new');
 assert.equal(bluetoothStability({connectedSeconds:600,dropsLastHour:1}),'drops');assert.equal(bluetoothStability({connectedSeconds:600,dropsLastHour:4}),'unstable');assert.equal(bluetoothStability(null),'unknown');
 const dir=mkdtempSync(join(tmpdir(),'tunebox-bluetooth-'));try{
  writeFileSync(join(dir,'config'),JSON.stringify({verified:true}));writeFileSync(join(dir,'source.json'),JSON.stringify({active:true}));
  writeFileSync(join(dir,'telemetry.json'),JSON.stringify({available:true,observedAt:100,devices:[{address:'AA:BB:CC:DD:EE:FF',name:'Phone',connected:true,link:{connectedSeconds:90,dropsLastHour:1,extra:'x'},transport:{codec:0,configuration:[0x21,0x15,2,53],state:'active',path:'/org/bluez/private'}},{address:'AA:BB:CC:DD:EE:00',name:'Bad',connected:true,link:{connectedSeconds:'1'},transport:{codec:999,configuration:[300]}}]}));
  const s=bluetoothState({directory:dir,configuration:join(dir,'config'),now:100});
  assert.deepEqual(s.devices[0].link,{connectedSeconds:90,dropsLastHour:1});assert.deepEqual(s.devices[0].transport,{codec:0,configuration:[0x21,0x15,2,53],state:'active'});
  assert.equal(s.devices[1].link,null);assert.equal(s.devices[1].transport,null);assert.equal(JSON.stringify(s).includes('private'),false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('3.26: Bluetooth unblocks the radio before switching the adapter on, and says which part failed',async()=>{
 const f=fixture();await f.bt.start(40);
 const unblock=f.calls.findIndex(c=>c[0]==='/usr/sbin/rfkill'&&c[1]==='unblock'&&c[2]==='bluetooth'),agent=f.calls.findIndex(c=>c[1]==='start'&&c[2]==='daw-one-bluetooth-agent.service');
 assert.ok(unblock>0&&unblock<agent);await f.bt.stop();
 const {bluetoothController:make,startFailure}=await import('../deploy/manager/bluetooth.mjs');
 const files=new Map([['config',{verified:true,output:'plughw:CARD=LouderRaspberry,DEV=0'}]]),controls=gains();
 const bt=make({directory:'/runtime',journal:'journal',configuration:'config',read:(p,d)=>files.get(p)??d,write:(p,v)=>files.set(p,structuredClone(v)),remove:p=>files.delete(p),run:async(p,a)=>{if(p==='/usr/bin/python3'&&a[1]==='ready')throw Error('rfkill');return '';},dsp:{get:async()=>({supported:true,controls,faults:[]}),set:async c=>{for(const v of c)controls.find(x=>x.id===v.id).value=v.value;}}});
 await assert.rejects(bt.start(40),e=>e.message===startFailure.adapter);
 assert.equal(files.has('journal'),false,'the failed start restored the player');
});
test('3.26: media controls are bounded, need the Bluetooth source and reach only the confirmed device',async()=>{
 assert.deepEqual(validateRequest({command:'bluetooth-media',args:{action:'next'}}),{command:'bluetooth-media',args:{action:'next'}});
 for(const args of [{action:'volume-up'},{action:'next',address:'AA:BB:CC:DD:EE:FF'},{}])assert.throws(()=>validateRequest({command:'bluetooth-media',args}));
 const f=fixture();await assert.rejects(f.bt.media('play'),/Choose the Bluetooth source first/);
 await f.bt.start(40);f.calls.length=0;await f.bt.media('pause');
 assert.deepEqual(f.calls,[['/usr/bin/python3','/usr/local/lib/daw-one-control/deploy/bluetooth/control.py','pause']]);
 await assert.rejects(f.bt.media('stop'),/Unsupported/);
 const control=readFileSync('deploy/bluetooth/control.py','utf8');
 assert.match(control,/MEDIA = \{'play': 'Play', 'pause': 'Pause', 'next': 'Next', 'previous': 'Previous'\}/);
 assert.match(control,/in approved\]/,'only a connected device on the approved list');
});
test('3.26: the receiver install gives the audio player D-Bus access, ignores the idle clock fault, and system maintenance refreshes it',()=>{
 const install=readFileSync('deploy/install-bluetooth.sh','utf8'),manager=readFileSync('deploy/install-manager.sh','utf8');
 assert.match(install,/<policy user="dawbluetooth">\n    <allow send_destination="org\.bluealsa\.TuneBox"\/>/);
 assert.match(install,/if\(blockingFaults\(faults\)\.length\)throw Error/);assert.doesNotMatch(install,/faults\.some\(f=>f\.active\)/);
 assert.match(install,/StateDirectory=bluealsa/);
 const refresh=install.indexOf('mode=refresh'),apt=install.indexOf('apt-get install');
 assert.ok(refresh>0&&apt>refresh&&install.slice(install.lastIndexOf('if [[ $mode == install ]]; then',apt),apt).length>0,'packages only in a real install');
 assert.match(install,/if \[\[ \$mode == refresh \]\]; then systemctl daemon-reload; echo 'Bluetooth receiver refreshed\.'; exit 0; fi/);
 // The manager install runs during system maintenance; the maintenance script itself stays as the bridge expects.
 assert.match(manager,/\nbash "\$repo\/deploy\/install-bluetooth\.sh" --refresh\nbash "\$repo\/deploy\/install-sources\.sh"\nsystemctl daemon-reload\n/);
 assert.match(install,/grep -q '"verified":true' \/etc\/daw-one\/bluetooth\.json 2>\/dev\/null \|\| \{ echo 'Bluetooth receiver not installed; nothing to refresh'; exit 0; \}/);
 assert.match(readFileSync('deploy/bluetooth/audio.mjs','utf8'),/stdio:\['ignore','inherit','inherit'\]/);
});
