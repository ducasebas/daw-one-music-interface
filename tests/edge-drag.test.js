import test from 'node:test';
import assert from 'node:assert/strict';
import {releaseMs,fingerSpeed,releaseDecision,dragThreshold} from '../src/edge-drag.js';
// 3.29.10 (owner, 17 December 2026: "hoe maken we het swipen nog smoother?").
test('3.29.10: a quick short flick opens or closes a bar; a slow short drag or a flick back does not',()=>{
 assert.equal(releaseDecision({shown:false,pull:20,speed:.8}),true);
 assert.equal(releaseDecision({shown:false,pull:20,speed:.1}),false);
 assert.equal(releaseDecision({shown:false,pull:dragThreshold+10,speed:-.6}),false,'pulled far, then flicked back');
 assert.equal(releaseDecision({shown:false,pull:dragThreshold,speed:0}),true);
 assert.equal(releaseDecision({shown:true,pull:-20,speed:-.8}),true);
 assert.equal(releaseDecision({shown:true,pull:-5,speed:-2}),false,'within the tap slop');
});
test('3.29.10: the rest of the slide follows the finger speed, between 200 and 700 ms',()=>{
 assert.equal(releaseMs(100,0),700);assert.equal(releaseMs(100,2),200);assert.equal(releaseMs(100,1),400);assert.equal(releaseMs(0,1),200);
 assert.equal(fingerSpeed([{t:0,y:0},{t:50,y:40},{t:100,y:100}]),1);assert.equal(fingerSpeed([{t:0,y:0},{t:300,y:0},{t:350,y:50}]),1);
});
