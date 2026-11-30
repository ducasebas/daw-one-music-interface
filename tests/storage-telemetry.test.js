import test from 'node:test';
import assert from 'node:assert/strict';
import {storageTelemetry} from '../server/host-telemetry.js';
const files=over=>p=>({'/sys/block/mmcblk0/device/name':'SA08G','/sys/block/mmcblk0/device/manfid':'0x000002','/sys/block/mmcblk0/device/date':'08/2018','/sys/block/mmcblk0/size':'15124992',...over}[p]??'');
test('3.18: the owner card is identified, its age and fill level produce plain warnings',()=>{
 const s=storageTelemetry(files(),()=>({blocks:1730000,bsize:4096,bavail:259000}),Date.UTC(2026,10,30));
 assert.equal(s.card.name,'SA08G');assert.equal(s.card.maker,'Toshiba / Kingston');assert.equal(s.card.made,'08/2018');assert.equal(s.card.ageYears,8);
 assert.equal(Math.round(s.card.capacityBytes/1e9),8);assert.equal(s.filesystem.usedPercent,85);assert.deepEqual(s.warnings,['old','full','small']);
});
test('3.18: a new large card shows no warnings; no sysfs or statfs gives null',()=>{
 const s=storageTelemetry(files({'/sys/block/mmcblk0/device/name':'SN128','/sys/block/mmcblk0/device/manfid':'0x000003','/sys/block/mmcblk0/device/date':'10/2026','/sys/block/mmcblk0/size':'250000000'}),()=>({blocks:30000000,bsize:4096,bavail:28000000}),Date.UTC(2026,11,5));
 assert.equal(s.card.maker,'SanDisk');assert.deepEqual(s.warnings,[]);
 assert.equal(storageTelemetry(()=>'',()=>{throw Error('no');}),null);
});
