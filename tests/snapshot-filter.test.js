import test from 'node:test';
import assert from 'node:assert/strict';
import {createSnapshotFilter,withoutClock,clockDrift} from '../src/snapshot-filter.js';
// 3.29.9 (owner, 17 December 2026: "soms lijkt er iets van hapering te zitten in de gui terwijl de muziek smooth loopt").
const snap=(position,observedAt,extra={})=>({mode:'music-assistant',sensors:{lastHeartbeat:observedAt},playback:{playing:true,position,observedAt,index:0,queue:[{id:'a'}]},...extra});
test('3.29.9: a snapshot that only moves the playback clock is skipped, anything else is applied',()=>{
 let time=0;const changed=createSnapshotFilter({now:()=>time});
 assert.equal(changed(snap(10,1000)),true);
 time=500;assert.equal(changed(snap(10.5,1500)),false,'the clock ran on as expected');
 time=1000;assert.equal(changed(snap(11.6,2000)),true,'a quarter second off is a correction');
 time=1500;assert.equal(changed(snap(12.1,2500,{outputVolume:{value:30}})),true,'another field changed');
 time=2000;assert.equal(changed({...snap(12.6,3000,{outputVolume:{value:30}}),playback:{...snap(12.6,3000).playback,playing:false}}),true,'pause');
});
test('3.29.9: the clock is refreshed at least every few seconds',()=>{
 let time=0;const changed=createSnapshotFilter({now:()=>time,quietMs:4000});
 assert.equal(changed(snap(0,0)),true);
 for(time=500;time<4000;time+=500)assert.equal(changed(snap(time/1000,time)),false);
 assert.equal(changed(snap(4,4000)),true);
});
test('3.29.9: the clock fields are the only ones left out',()=>{
 const text=withoutClock(snap(5,10));assert.ok(!text.includes('"position"'));assert.ok(!text.includes('lastHeartbeat'));assert.ok(text.includes('"playing":true'));
 assert.equal(clockDrift(snap(5,0),snap(6,1000)),0);assert.equal(clockDrift(snap(5,0),snap(5,1000)),1);
});
