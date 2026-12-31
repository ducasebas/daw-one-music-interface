import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PlayerHeal} from '../server/player-heal.js';
import {LiveMusicService} from '../server/ma-service.js';

const tick=()=>new Promise(r=>setImmediate(r));
function setup(code='player-missing'){
 let t=0;const calls=[],logs=[],music={errorCode:code,stopped:false,config:{url:'http://192.168.1.10:8095'},reconnects:0,reconnect(){this.reconnects++;return true;}};
 const heal=new PlayerHeal({music,manage:async r=>{calls.push(r);return {playerId:'aa:bb:cc:dd:ee:ff',reconnected:true};},log:m=>logs.push(m),now:()=>t,graceMs:20000,spacingMs:600000});
 return {heal,music,calls,logs,advance:ms=>{t+=ms;}};
}
test('3.30.9: a missing own player is reconnected once, after a grace period, through the guarded manager command',async()=>{
 const s=setup();
 assert.equal(s.heal.update(),false);s.advance(10000);assert.equal(s.heal.update(),false);
 s.advance(11000);assert.equal(s.heal.update(),true);await tick();await tick();
 assert.deepEqual(s.calls,[{command:'music-player-server',args:{url:'http://192.168.1.10:8095',confirmed:true}}]);
 assert.equal(s.music.reconnects,1);assert.equal(s.heal.state().result,'reconnected');
 s.advance(60000);s.heal.update();s.advance(60000);assert.equal(s.heal.update(),false,'no second attempt within ten minutes');
 assert.equal(s.calls.length,1);
});
test('3.30.9: other connection failures never restart the player',()=>{
 for(const code of ['connection','auth-failed',null]){const s=setup(code);s.heal.update();s.advance(60000);assert.equal(s.heal.update(),false);assert.equal(s.calls.length,0);}
});
test('3.30.9: a failed automatic reconnection is logged and not retried in a loop',async()=>{
 const s=setup();s.heal.manage=async()=>{throw Error('Pause the local source first.');};
 s.heal.update();s.advance(21000);s.heal.update();await tick();await tick();
 assert.equal(s.heal.state().result,'failed');assert.match(s.logs.at(-1),/Automatic player reconnection failed: Pause the local source first/);
 s.advance(30000);assert.equal(s.heal.update(),false);
});
test('3.30.9: Music Assistant failures are logged with their cause and retried within 10 seconds',async()=>{
 const warn=console.warn,lines=[];console.warn=m=>lines.push(m);
 try{
  const transport={connect:async()=>{throw Error('Music Assistant handshake timed out');},close(){},subscribe(){return()=>{};},info:null};
  const service=new LiveMusicService({url:'http://192.168.1.10:8095',token:'',playerId:'p',volumeLimit:40},{transport,retryMs:1000});
  service.retryCount=9;await service.start();
  assert.equal(service.errorCode,'connection');
  assert.match(lines.at(-1),/Music Assistant connection failed: .*\(connection\) · Music Assistant handshake timed out/);
  const before=lines.length;service.failed(service.error,service.errorCode);assert.equal(lines.length,before,'the same failure is logged once');
  service.stopped=true;clearTimeout(service.retryTimer);
  assert.match(readFileSync('server/ma-service.js','utf8'),/Math\.min\(\s*10000,/);
 }finally{console.warn=warn;}
});
test('3.30.9: Bluetooth stops in standby with the output muted, and power actions never stop at preparation',()=>{
 const server=readFileSync('server/index.js','utf8');
 assert.match(server,/request\?\.command==='bluetooth-stop'\?stopBluetooth\(request\)/);
 const fn=server.slice(server.indexOf('async function stopBluetooth('),server.indexOf('const manage=async'));
 const mute=fn.indexOf("'output-volume',args:{muted:true}"),lift=fn.indexOf("enabled:false"),stop=fn.indexOf('managerRequest(request)',lift),back=fn.indexOf("enabled:true"),unmute=fn.indexOf("muted:false");
 assert.ok(mute>0&&mute<lift&&lift<stop&&stop<back&&back<unmute,'mute, lift standby, stop, standby again, unmute');
 assert.match(fn,/catch\{return managerRequest\(request\);\}/,'no mute confirmed: standby is never lifted');
 assert.match(fn,/Exit standby before changing DSP/,'a refused stop is retried the safe way');
 assert.match(server,/new PlayerHeal\(\{music,manage/);
});
test('3.30.9: Resume locally is offered while Music Assistant is away, and the real cause is shown',()=>{
 const ui=readFileSync('src/LocalControl.jsx','utf8');
 assert.match(ui,/\{local\.standby&&<button disabled=\{unavailable\|\|pausing\} onClick=\{\(\)=>send\('resume'\)\}>/);
 assert.doesNotMatch(ui,/local\.playbackFault&&local\.standby&&<button/);
 const nl=JSON.parse(readFileSync('shared/locales/nl.json','utf8'));
 for(const k of ['Music Assistant answers, but this TuneBox player is missing there. TuneBox reconnects it once by itself.','TuneBox cannot reach the Music Assistant server. Check Wi-Fi and the server address.'])assert.ok(nl[k]&&nl[k]!==k);
});
