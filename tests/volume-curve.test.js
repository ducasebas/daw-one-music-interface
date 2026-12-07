import test from 'node:test';
import assert from 'node:assert/strict';
import {ampStepFor,ampPercent} from '../shared/volume-curve.js';
import {outputRaw} from '../deploy/manager/output-volume.mjs';
import {OutputVolume} from '../server/output-volume.js';

const db=step=>step===0?-Infinity:outputRaw(step)-103;

test('3.28.3: the local master volume follows a natural scale (50 % ≈ −12 dB, 25 % ≈ −24 dB, 100 % = 0 dB)',()=>{
 assert.equal(db(ampStepFor(100)),0);
 assert.ok(Math.abs(db(ampStepFor(50))+12)<=1,String(db(ampStepFor(50))));
 assert.ok(Math.abs(db(ampStepFor(25))+24)<=1,String(db(ampStepFor(25))));
 assert.equal(ampStepFor(0),0,'0 stays silence');assert.equal(db(ampStepFor(1)),-60,'the manager floor');
 for(let p=1;p<100;p++)assert.ok(ampStepFor(p+1)>=ampStepFor(p),'louder never maps lower: '+p);
});
test('3.28.3: shipping the scale does not change the amplifier; only the shown percentage changes',()=>{
 // The owner's TuneBox on 7 December 2026: manager step 46, raw 70, −33 dB. It is shown as about 15 % now.
 assert.equal(outputRaw(46),70);assert.equal(ampPercent(46),15);
 const shown=ampPercent(46),again=ampStepFor(shown);assert.ok(Math.abs(db(again)-db(46))<=1,'the same level when touched again');
});
test('3.28.3: one-percent presses near the top always move the amplifier, and the saved ceiling is respected',async()=>{
 let current={supported:true,softMuteSupported:true,sessionId:'11111111-2222-4333-8444-555555555555',value:100,muted:false};const sent=[];
 const output=new OutputVolume({directory:'/state',read:()=>({}),write:()=>{},manage:async({command,args})=>{if(command==='output-volume'){sent.push(args.value);current={...current,value:args.value};}return current;}});
 await output.refresh();assert.equal(output.status().value,100);
 await output.control({type:'volume',value:99},{limit:100});assert.equal(sent.at(-1),99,'down by one step');
 const before=output.status().value;await output.control({type:'volume',value:before+1},{limit:100});assert.equal(sent.at(-1),100,'back up by one step');
 // A saved ceiling of 40 amplifier steps is about 13 % on the natural scale; the manager is never asked for more.
 await assert.rejects(output.control({type:'volume',value:20},{limit:40}),/exceeds the saved TuneBox limit/);
 await output.control({type:'volume',value:13},{limit:40});assert.ok(sent.at(-1)<=40);
});
