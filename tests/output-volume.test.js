import test from 'node:test';
import {ampStepFor,ampPercent} from '../shared/volume-curve.js';
import assert from 'node:assert/strict';
import {outputVolumeController,parseOutputVolume,outputRaw} from '../deploy/manager/output-volume.mjs';
import {OutputVolume} from '../server/output-volume.js';
import {DeviceManager,validateRequest} from '../shared/device-manager.js';
import {bindPlaybackEvent,volumeScope} from '../shared/control-target.js';
import {remoteEvent,remoteView} from '../server/remote-control.js';
import {assertLocalVolumeSafe} from '../server/local-volume-safety.js';

const sessionId='11111111-2222-4333-8444-555555555555';
const rawText=n=>`numid=1,iface=MIXER,name='Digital Volume'\n  ; type=INTEGER,access=rw---R--,values=1,min=0,max=127,step=0\n  : values=${n}\n`;
function amplifier({initial=103,limit=async()=>40,tlv=false,...timing}={}){
 let raw=initial;const writes=[],files=new Map();
 const run=async(program,args)=>{
  assert.equal(program,'/usr/bin/amixer');
  if(args.includes('cget')){if(tlv)throw Object.assign(Error('TLV'),{stdout:rawText(raw),stderr:'amixer: Control sysdefault:1 element TLV read error: No such device or address\n'});return rawText(raw);}
  assert.ok(args.includes('-q'));assert.deepEqual(args.slice(-3,-1),['cset','name=Digital Volume']);
  raw=Number(args.at(-1));writes.push(raw);return '';
 };
 const controller=outputVolumeController({run,path:'/volume',read:p=>files.get(p),write:(p,v)=>files.set(p,structuredClone(v)),limit,...timing});
 return {controller,writes,raw:()=>raw};
}
const status=value=>({supported:true,sessionId,value,muted:value===0,source:'local-amplifier'});
function outputFixture(){
 const calls=[],writes=[],config={player_id:'tb',values:{volume_control:{value:'native'},mute_control:{value:'native'}}};
 let hardware=status(12);
 const players=[{player_id:'all',type:'group',provider:'sync_group',available:true,group_members:['tb','remote']},{player_id:'tb',type:'player',provider:'squeezelite',available:true,group_members:['remote'],volume_level:12},{player_id:'remote',type:'player',provider:'squeezelite',available:true,volume_level:100}];
 const music={status:'connected',playerId:'all',config:{playerId:'all',url:'http://music.local:8095',controlEnabled:true},transport:{
  command:async name=>{calls.push(['ma-read',name]);assert.equal(name,'players/all');return structuredClone(players);},
  playerConfig:async id=>{calls.push(['config-read',id]);return structuredClone(config);},
  control:async(id,action,value)=>{calls.push(['ma-write',id,action,value]);assert.equal(hardware.value,0);assert.equal(id,'tb');},
  savePlayerConfig:async(id,values)=>{calls.push(['config-write',id,structuredClone(values)]);assert.equal(hardware.value,0);assert.equal(id,'tb');for(const [key,value]of Object.entries(values))config.values[key]={value};}
 }};
 const manage=async request=>{calls.push(['manager',structuredClone(request)]);if(request.command==='output-volume')hardware={...hardware,...request.args,value:request.args.value??hardware.value,muted:request.args.muted??request.args.value===0};return hardware;};
 const output=new OutputVolume({manage,music,localId:'tb',directory:'/state',read:()=>({}),write:(...args)=>writes.push(args)});
 return {output,music,players,config,calls,writes,hardware:()=>hardware};
}
test('the confirmed raw control maps unity 103 to the maximum; +24 dB is never exposed',async()=>{
 assert.equal(parseOutputVolume(rawText(103)),103);assert.equal(outputRaw(100),103);assert.equal(outputRaw(0),0);
 for(const raw of [-1,128,'1,2'])assert.throws(()=>parseOutputVolume(rawText(raw)),/verified/);
 assert.throws(()=>parseOutputVolume(rawText(103).replace('max=127','max=255')),/verified/);
 const f=amplifier({tlv:true});assert.equal((await f.controller.get()).value,100);
 await f.controller.set({value:40});assert.equal(f.raw(),67);assert.ok(f.writes.every(n=>n<=103));
});
test('ALSA metadata failure is tolerated only for the exact targeted TLV warning',async()=>{
 for(const stderr of ['No such device','Permission denied','amixer: Control sysdefault:1 element TLV read error: No such device or address\nI2C write failed']){
  const c=outputVolumeController({read:()=>({}),run:async()=>{throw Object.assign(Error('read'),{stdout:rawText(103),stderr});}});
  await assert.rejects(c.get(),/did not answer/);
 }
});
test('lowering and muting remain independent of missing configuration; increases obey the local ceiling',async()=>{
 const f=amplifier({limit:async()=>{throw Error('offline');}});
 await f.controller.set({value:35});const mute=await f.controller.set({muted:true});assert.equal(f.raw(),0);assert.equal(mute.value,35);assert.equal(mute.muted,true);
 await f.controller.set({muted:false});assert.equal(f.raw(),outputRaw(35));
 await assert.rejects(f.controller.set({value:41}),/saved TuneBox limit/);
 await f.controller.set({value:0});await f.controller.set({value:13});assert.equal((await f.controller.get()).value,13,'one-dB quantization must not trap a +1 button');
});
test('mute supersedes an older queued increase and later level edits do not undo an explicit mute',async()=>{
 let release;const f=amplifier({initial:outputRaw(20),limit:()=>new Promise(r=>release=r)});
 const old=f.controller.set({value:35});while(!release)await new Promise(r=>setImmediate(r));
 const mute=f.controller.set({muted:true});release(40);await Promise.all([old,mute]);assert.deepEqual(f.writes,[0]);
 await f.controller.set({value:30});assert.equal(f.raw(),0);assert.equal((await f.controller.get()).muted,true);
});
test('readback failure is reported rather than pretending a requested volume was applied',async()=>{
 const c=outputVolumeController({read:()=>({}),run:async(_p,a)=>a.includes('cget')?rawText(103):'',write:()=>assert.fail('never persist an unverified write')});
 await assert.rejects(c.set({value:0}),/did not confirm/);
});
test('master writes are bounded while mute skips the slider pacing and stale manager identities cannot raise output',async()=>{
 let now=0;const f=amplifier({initial:outputRaw(10),clock:()=>now,sleep:async ms=>{now+=ms;}});
 const first=await f.controller.get();await f.controller.set({value:20,sessionId:first.sessionId});await f.controller.set({value:30,sessionId:first.sessionId});assert.equal(now,120);
 await f.controller.set({muted:true,sessionId:first.sessionId});assert.equal(now,120,'a mute adds no pacing delay');
 const before=f.writes.length;await assert.rejects(f.controller.set({value:35,sessionId:'old'}),/restarted/);assert.equal(f.writes.length,before);
 await f.controller.set({value:0,sessionId:'old'});assert.equal(f.raw(),0);
});
test('the manager handles local volume and mute while an unrelated device task is waiting',async()=>{
 let release;const calls=[],manager=new DeviceManager({perform:async(command,args)=>{calls.push(command);if(command==='clock')return new Promise(r=>release=r);return args;}});
 const job=manager.request({command:'clock'});assert.equal(manager.busy,true);
 assert.deepEqual(await manager.request({command:'output-volume',args:{muted:true}}),{muted:true});
 await manager.request({command:'output-level'});release({});await job;assert.deepEqual(calls,['clock','output-volume','output-level']);
 for(const args of [{playerId:'remote',value:100},{value:101},{value:2.5},{muted:'yes'},{}])assert.throws(()=>validateRequest({command:'output-volume',args}),/Invalid local amplifier/);
});
test('MA outage, missing room inventory and a group edit never redirect or disable the local lane',async()=>{
 const f=outputFixture();await f.output.refresh();f.calls.length=0;f.music.status='disconnected';f.music.players=[];f.music.roomCommandBusy=true;
 await f.output.control({type:'volume',value:10,outputId:sessionId});await f.output.control({type:'mute',value:true,outputId:sessionId,sourceId:null});
 assert.equal(f.calls.length,2);assert.ok(f.calls.every(c=>c[0]==='manager'));assert.equal(f.output.status().supported,true);
});
test('fixed-input setup touches only the PCM-identified physical endpoint, after confirmed local attenuation',async()=>{
 const f=outputFixture(),before=structuredClone(f.players[2]);await f.output.refresh();await f.output.configureMusic();
 assert.deepEqual(f.players[2],before);assert.equal(f.output.status().setupRequired,false);assert.equal(f.hardware().value,0);
 const zero=f.calls.findIndex(c=>c[0]==='manager'&&c[1].args?.value===0),input=f.calls.findIndex(c=>c[0]==='ma-write');assert.ok(zero>=0&&input>zero);
 assert.deepEqual(f.calls.filter(c=>c[0]==='ma-write'),[['ma-write','tb','volume',100]]);
 assert.equal(f.config.values.volume_control.value,'none');assert.equal(f.config.values.mute_control.value,'none');assert.equal(f.writes.length,1);
});
test('a configured group or an external volume redirect cannot be promoted to the local fixed input',async()=>{
 for(const kind of ['group','redirect']){
  const f=outputFixture();if(kind==='group')f.players[1].type='group';else f.config.values.volume_control.value='remote';
  await assert.rejects(f.output.configureMusic(),/Verify this TuneBox|native volume/);
  assert.ok(!f.calls.some(c=>['ma-write','config-write'].includes(c[0])));assert.equal(f.writes.length,0);
 }
});
test('a failed input migration stays at minimum and keeps local controls usable',async()=>{
 const f=outputFixture();await f.output.refresh();f.music.transport.savePlayerConfig=async()=>{throw Error('MA refused');};
 await assert.rejects(f.output.configureMusic(),/MA refused/);assert.equal(f.hardware().value,0);assert.equal(f.output.status().supported,true);assert.equal(f.output.status().setupRequired,true);
 await f.output.control({type:'volume',value:10});assert.equal(f.hardware().value,ampStepFor(10),'3.28.3: the natural scale is translated to the manager step');assert.equal(f.writes.length,0);
});
test('a concurrent level increase cannot undo the minimum while the MA input changes',async()=>{
 const f=outputFixture();let release;f.music.transport.control=()=>new Promise(r=>release=r);
 const setup=f.output.configureMusic();while(!release)await new Promise(r=>setImmediate(r));assert.equal(f.hardware().value,0);
 await assert.rejects(f.output.control({type:'volume',value:20}),/configured at volume 0/);
 await f.output.control({type:'mute',value:true});release();await setup;assert.equal(f.hardware().value,0);
});
test('hardware scope and phone volume stay local when the selected group or its revision changes',()=>{
 const snapshot={mode:'music-assistant',outputVolume:status(12),controlTarget:{playerId:'all',revision:'a'.repeat(64)},playback:{volume:100,muted:false,queue:[]},preferences:{maxVolume:100,prefs:{volumeLimitConfigured:true}},musicAssistant:{volumeLimit:100}};
 const before=volumeScope(snapshot);snapshot.controlTarget={playerId:'remote',revision:'b'.repeat(64)};assert.equal(volumeScope(snapshot),before);
 assert.deepEqual(bindPlaybackEvent({type:'volume',value:15},snapshot),{type:'volume',value:15,outputId:sessionId,sourceId:null});
 const view=remoteView(snapshot);assert.equal(view.playback.volume,12);assert.equal(view.outputId,sessionId);
 assert.deepEqual(remoteEvent({type:'volume',value:15,target:{playerId:'all',revision:'c'.repeat(64)}},view),{type:'volume',value:15,outputId:sessionId,sourceId:null});
 assert.throws(()=>remoteEvent({type:'volume',value:15,outputId:'old'},view),/restarted/);
 assert.deepEqual(remoteEvent({type:'mute',value:true,outputId:'old'},view),{type:'mute',value:true,outputId:sessionId,sourceId:null});
});
test('only TuneBox is checked against its ceiling; an external fixed-level digital source can stay at 100',()=>{
 const service={localVolumeId:'tb',localOutput:()=>status(12),config:{playerId:'all',volumeLimit:40},players:[],playback:{volume:100}};
 assert.doesNotThrow(()=>assertLocalVolumeSafe(service,[{id:'tb'},{id:'remote',volume:100}]));
 service.localOutput=()=>status(90);assert.throws(()=>assertLocalVolumeSafe(service,[{id:'tb'}]),/TuneBox/);
 assert.doesNotThrow(()=>assertLocalVolumeSafe(service,[{id:'remote',volume:100}]));
});

// 3.28.9: automatic-sound make-up on the local amplifier.
function compensationFixture(start=20){
 let hw={...status(start),muted:false};const writes=[];
 const manage=async r=>{if(r.command==='output-volume'){writes.push(r.args);hw={...hw,value:r.args.value??hw.value,muted:r.args.muted??false};}return structuredClone(hw);};
 const output=new OutputVolume({manage,music:null,localId:null,directory:'/state',read:()=>({}),write:()=>{}});
 return {output,writes,hw:()=>hw};
}
test('3.28.9: compensation raises the amplifier step by the make-up while the wall keeps the chosen volume',async()=>{
 const {output,writes,hw}=compensationFixture();await output.refresh();
 await output.control({type:'volume',value:30,outputId:sessionId},{limit:100});
 const plain=hw().value;assert.equal(output.state.value,30);
 assert.equal(await output.compensate(1.8,{limit:100}),true);
 assert.equal(output.state.value,30,'the shown volume does not change');
 assert.ok(hw().value-plain>=2&&hw().value-plain<=5,`step rose about 1.8 dB at ~0.6 dB per step (${plain} → ${hw().value})`);
 assert.equal(output.state.compensationDb,1.8);
 // A later press still lands on the chosen percentage plus the make-up.
 await output.control({type:'volume',value:31,outputId:sessionId},{limit:100});assert.equal(output.state.value,31);
 assert.equal(await output.compensate(0,{limit:100}),true);
 assert.equal(output.state.value,31);assert.equal(hw().value,ampStepFor(31),'back to the plain step');
 assert.ok(writes.every(w=>w.value<=100));
});
test('3.28.9: compensation never exceeds the saved ceiling and never wakes a muted or silent amplifier',async()=>{
 const {output,writes,hw}=compensationFixture();await output.refresh();
 await output.control({type:'volume',value:ampPercent(60),outputId:sessionId},{limit:60});
 const atCeiling=hw().value;assert.ok(atCeiling<=60);
 await output.compensate(3,{limit:60});assert.equal(hw().value,60,'capped at the ceiling in steps');assert.equal(output.state.value,ampPercent(60));
 await output.compensate(0,{limit:60});
 await output.control({type:'mute',value:true,outputId:sessionId},{limit:60});const muted=writes.length;
 assert.equal(await output.compensate(2,{limit:60}),false);assert.equal(writes.length,muted,'no write while muted');
 await output.control({type:'volume',value:0},{limit:60});const silent=writes.length;
 assert.equal(await output.compensate(1,{limit:60}),false);assert.equal(writes.length,silent,'no write at 0');
 assert.equal(await output.compensate(1,{limit:60}),false,'unchanged value is a no-op');
});
