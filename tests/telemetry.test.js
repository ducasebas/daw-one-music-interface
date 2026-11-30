import test from 'node:test';
import assert from 'node:assert/strict';
import {telemetrySelection,telemetryReadings,telemetryDefaults} from '../shared/telemetry.js';
import {nowPlayingWidget,widgetCatalog} from '../shared/now-playing.js';
import {settings} from '../shared/settings.js';
const now=Date.parse('2026-11-30T10:00:00Z');
const snap={hostTelemetry:{cpu:{usagePercent:23.4,temperatureC:51.25},memory:{totalBytes:2e9,usedBytes:1e9},power:{observedAt:now-1000,watts:7.24,contractWatts:90}},hardwareTelemetry:{temperature:{status:'ok',value:24.31}}};
test('3.18: telemetry readings are real values or explicitly unavailable; selection is bounded and deduplicated',()=>{
 assert.deepEqual(telemetrySelection(['cpu','cpu','bogus','power','memory','caseTemp','contract']),['cpu','power','memory','caseTemp']);
 assert.deepEqual(telemetrySelection(undefined),telemetryDefaults);
 const r=Object.fromEntries(telemetryReadings(['levels','power','cpu','caseTemp'],snap,{now}).map(x=>[x.id,x]));
 assert.equal(r.levels.live,true);assert.equal(r.power.value,'7.2 W');assert.equal(r.cpu.value,'23%');assert.equal(r.caseTemp.value,'24.3 °C');
 assert.equal(telemetryReadings(['power'],snap,{now:now+60000})[0].value,null,'a stale power reading is not shown');
 assert.equal(telemetryReadings(['cpu'],snap,{now,offline:true})[0].value,null);
});
test('3.18: the Telemetry widget is wide, uses the owner choice and is a selectable widget; settings keep the choice',()=>{
 assert.ok(widgetCatalog.includes('telemetry'));
 const w=nowPlayingWidget('telemetry',{...snap,preferences:{prefs:{telemetry:['cpuTemp','memory']}}},{now,powerNow:now});
 assert.equal(w.wide,true);assert.deepEqual(w.readings.map(r=>r.value),['51.3 °C','50%']);
 assert.deepEqual(settings({telemetry:['memory','cpu']}).telemetry,['memory','cpu']);
 const t=nowPlayingWidget('temperature',snap);assert.equal(t.icon,'case-temp');
});
