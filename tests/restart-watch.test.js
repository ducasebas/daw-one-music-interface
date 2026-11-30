import test from 'node:test';
import assert from 'node:assert/strict';
import {RestartWatch,resetReason} from '../server/restart-watch.js';
import {unexpectedRestartNotice} from '../shared/wall.js';
const store=()=>{const files=new Map();return {files,read:p=>files.get(p),write:(p,v)=>files.set(p,JSON.parse(JSON.stringify(v)))};};
test('3.18: a new boot after a run without a clean stop gives one unexpected-restart notice with the reset reason',()=>{
 const s=store();let t=Date.parse('2026-11-30T09:00:00Z');const now=()=>t;
 const first=new RestartWatch({directory:'/s',currentBoot:'a',now,read:s.read,write:s.write,reason:()=>'watchdog'});assert.equal(first.notice(),null);
 t+=60000;first.heartbeat();
 // Power cut: no stopped(). Next boot:
 t+=600000;const second=new RestartWatch({directory:'/s',currentBoot:'b',now,read:s.read,write:s.write,reason:()=>'watchdog'});
 assert.equal(second.notice().reason,'watchdog');assert.equal(second.notice().lastSeen,'2026-11-30T09:01:00.000Z');
 // An app restart in the same boot keeps the notice; a clean stop then a new boot does not create a new one.
 const again=new RestartWatch({directory:'/s',currentBoot:'b',now,read:s.read,write:s.write});assert.equal(again.notice().at,second.notice().at);
 again.stopped();t+=1000;const clean=new RestartWatch({directory:'/s',currentBoot:'c',now,read:s.read,write:s.write,reason:()=>'power'});
 assert.equal(clean.notice().at,second.notice().at,'the old notice stays until it expires');
 t+=4*86400000;clean.stopped();const later=new RestartWatch({directory:'/s',currentBoot:'d',now,read:s.read,write:s.write});assert.equal(later.notice(),null);
});
test('3.18: the bootloader reset status distinguishes a watchdog reset from power-on',()=>{
 const word=v=>{const b=Buffer.alloc(4);b.writeUInt32BE(v);return b;};
 assert.equal(resetReason(()=>word(0x1020)),'watchdog');assert.equal(resetReason(()=>word(0x1000)),'power');
 assert.equal(resetReason(()=>{throw Error('no device tree');}),null);
});
test('3.18: the notification explains the reason, carries the time and can be dismissed by its timestamp',()=>{
 const snap={unexpectedRestart:{at:'2026-11-30T09:10:00Z',lastSeen:'2026-11-30T09:01:00Z',reason:'power'},preferences:{clock:{timeZone:'Europe/Amsterdam'}}};
 const n=unexpectedRestartNotice(snap);assert.equal(n.attention,true);assert.match(n.detail,/power was interrupted/);assert.equal(n.params.time,'30 Nov, 10:01');
 assert.equal(unexpectedRestartNotice(snap,'2026-11-30T09:10:00Z'),null);assert.equal(unexpectedRestartNotice({}),null);
 assert.match(unexpectedRestartNotice({...snap,unexpectedRestart:{...snap.unexpectedRestart,reason:'watchdog'}}).detail,/SD card/);
});
