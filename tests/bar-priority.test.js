import test from 'node:test';
import assert from 'node:assert/strict';
import {markBarsMoving,barsBusy,slideMs} from '../src/bar-priority.js';
test('the Retro ride pauses its paints only while a bar slides',()=>{
 assert.equal(barsBusy(10),false);markBarsMoving(1000);
 assert.equal(barsBusy(1001),true);assert.equal(barsBusy(1000+slideMs-1),true);assert.equal(barsBusy(1000+slideMs+1),false);
 markBarsMoving(1500);markBarsMoving(1200);assert.equal(barsBusy(1500+slideMs-1),true);
});
