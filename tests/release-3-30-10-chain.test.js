// 3.30.9: the owner's 31 December 2026 outage, replayed against the real manager controllers with a fake ALSA card.
// Chain: Bluetooth in use, Music Assistant lost, TuneBox pauses itself (local standby), Bluetooth stop is refused,
// reboot keeps both records, the boot recovery fails, the player cannot start, power off and restart are refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,existsSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {dspController} from '../deploy/manager/dsp.mjs';
import {bluetoothController} from '../deploy/manager/bluetooth.mjs';

function card(){
 const values=new Map([[1,0],[2,-18],[3,-18],[4,1]]),writes=[];
 const raw=()=>`numid=1,iface=MIXER,name='00020 Hz'\n ; type=INTEGER,access=rw---,values=1,min=-15,max=15\n : values=${values.get(1)}\nnumid=2,iface=MIXER,name='Channel Left Gain'\n ; type=INTEGER,access=rw---,values=1,min=-110,max=0\n : values=${values.get(2)}\nnumid=3,iface=MIXER,name='Channel Right Gain'\n ; type=INTEGER,access=rw---,values=1,min=-110,max=0\n : values=${values.get(3)}\nnumid=4,iface=MIXER,name='Equalizer'\n ; type=ENUMERATED,access=rw---,values=1,items=2\n : values=${values.get(4)}\n`;
 const services=new Map([['tunebox-player.service','active']]);
 const run=async(path,args)=>{
  if(path==='/usr/bin/amixer'&&args.includes('contents'))return raw();
  if(path==='/usr/bin/amixer'&&args.includes('cset')){const id=Number(args.find(a=>a.startsWith('numid=')).slice(6)),value=Number(args.at(-1));values.set(id,value);writes.push([id,value]);return '';}
  if(path==='/usr/bin/systemctl'){const [action,unit]=args;if(action==='is-active')return services.get(unit)||'inactive';if(action==='stop')services.set(unit,'inactive');if(action==='start')services.set(unit,'active');return '';}
  return '';
 };
 return {run,values,writes,services,gains:()=>[values.get(2),values.get(3)]};
}
function device(dir,c){
 const files=new Map([['config',{verified:true,output:'plughw:CARD=LouderRaspberry,DEV=0'}]]);
 const dsp=dspController({run:c.run,statePath:join(dir,'standby.json'),volumePath:join(dir,'local-volume.json')});
 const bt=()=>bluetoothController({run:c.run,dsp,directory:'/runtime',journal:join(dir,'bluetooth-restore.json'),configuration:'config',
  read:(p,f)=>{if(files.has(p))return files.get(p);try{return JSON.parse(readFileSync(p,'utf8'));}catch{return f;}},
  write:(p,v)=>files.set(p,structuredClone(v)),remove:p=>{files.delete(p);rmSync(p,{force:true});},
  exists:p=>files.has(p)||existsSync(p),hardwareIdle:()=>true});
 return {dsp,bt,files};
}

test('3.30.10 chain: Bluetooth stops in local standby without becoming audible, and Resume restores the normal gains',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tunebox-chain-')),c=card(),d=device(dir,c),bt=d.bt();
 try{
  await bt.start(40);assert.ok(d.files.has(join(dir,'bluetooth-restore.json')),'Bluetooth session journal');
  assert.equal(c.services.get('tunebox-player.service'),'inactive','player stopped for Bluetooth');
  await d.dsp.standby(true);assert.deepEqual(c.gains(),[-110,-110],'TuneBox paused itself: amplifier silent');
  // Before 3.30.9 this threw "Exit standby before changing DSP" and left Bluetooth stuck.
  await bt.stop();
  assert.equal(d.files.has(join(dir,'bluetooth-restore.json')),false,'Bluetooth is released');
  assert.equal(c.services.get('tunebox-player.service'),'active','player restarted for Music Assistant');
  assert.deepEqual(c.gains(),[-110,-110],'still silent while in standby');
  const saved=JSON.parse(readFileSync(join(dir,'standby.json'),'utf8'));assert.deepEqual(saved.map(g=>g.value),[-18,-18],'normal gains wait in the standby record');
  await d.dsp.standby(false);assert.deepEqual(c.gains(),[-18,-18],'Resume locally restores the normal level');
  assert.equal(existsSync(join(dir,'standby.json')),false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('3.30.10 chain: a TuneBox that boots with both records (the owner\'s state) recovers by itself',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tunebox-chain-')),c=card(),d=device(dir,c);
 try{
  await d.bt().start(40);await d.dsp.standby(true);
  // Reboot: the runtime source state is gone, both /var/lib records remain.
  const journal=d.files.get(join(dir,'bluetooth-restore.json'));d.files.clear();d.files.set('config',{verified:true,output:'plughw:CARD=LouderRaspberry,DEV=0'});d.files.set(join(dir,'bluetooth-restore.json'),journal);
  c.services.set('tunebox-player.service','inactive');
  // daw-one-bluetooth-recover.service runs deploy/bluetooth/recover.mjs: stop({restartPlayers:false}).
  await d.bt().stop({restartPlayers:false});
  assert.equal(d.files.has(join(dir,'bluetooth-restore.json')),false,'boot recovery succeeds, so the player dependency is met');
  assert.deepEqual(c.gains(),[-110,-110],'silent until the backend lifts the boot standby');
  // restoreAfterBoot: local-standby off (no longer refused, Bluetooth is inactive).
  await d.dsp.standby(false);assert.deepEqual(c.gains(),[-18,-18]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('3.30.10 chain: outside standby the DSP still applies immediately, and a non-gain change in standby applies at once',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tunebox-chain-')),c=card(),d=device(dir,c);
 try{
  await d.dsp.set([{id:1,value:-3}]);assert.equal(c.values.get(1),-3);
  await d.dsp.standby(true);await d.dsp.set([{id:1,value:-5},{id:2,value:-20}]);
  assert.equal(c.values.get(1),-5,'EQ applies now');assert.equal(c.values.get(2),-110,'gain stays silent');
  await d.dsp.standby(false);assert.equal(c.values.get(2),-20,'the deferred gain applies on resume');
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('3.30.10 chain: restart and power off never stop on playback, standby, sources, Music Assistant or preparation',()=>{
 const adapter=readFileSync('deploy/manager/root-adapter.mjs','utf8'),server=readFileSync('server/index.js','utf8');
 assert.match(adapter,/if\(command==='reboot'\)\{await stopForPower\(\);return power\.reboot\(\);\}/);
 assert.match(adapter,/if\(command==='power-off'\)\{await stopForPower\(\);return power\.queue\(\);\}/);
 assert.match(adapter,/try\{await step\(\);\}catch\(e\)\{console\.warn/);
 assert.doesNotMatch(adapter,/Stop playback before restarting TuneBox/);
 assert.doesNotMatch(server,/Finish audio measurements before restarting/);
 for(const helper of ['deploy/manager/reboot.sh','deploy/manager/power-off.sh'])assert.match(readFileSync(helper,'utf8'),/systemctl stop "\$unit"/,'the helper stops the local player itself');
});
