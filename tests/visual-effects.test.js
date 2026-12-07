import test from 'node:test';
import assert from 'node:assert/strict';
import {effectStyle,effectStyles,BeatDetector,bandEnergy} from '../shared/visual-effects.js';
// 3.28.7: Visual effects picks a style from the genre and lights up on real beats from the PCM analysis.
test('the genre chooses the light-show style; unknown or missing genres get the calm Aurora',()=>{
 assert.equal(effectStyle(['Deep House']),'pulse');assert.equal(effectStyle(['Alternative Rock']),'fire');
 assert.equal(effectStyle(['Hip-Hop']),'bounce');assert.equal(effectStyle(['Jazz']),'smoke');
 assert.equal(effectStyle(['Ambient','Electronic']),'aurora');assert.equal(effectStyle(['Reggaeton']),'tropical');
 assert.equal(effectStyle(['Pop']),'confetti');assert.equal(effectStyle('Techno'),'pulse');
 assert.equal(effectStyle([]),'aurora');assert.equal(effectStyle(undefined),'aurora');assert.equal(effectStyle(['Polka']),'aurora');
 for(const id of Object.keys(effectStyles))assert.ok(effectStyles[id].hues.length===3);
});
const frame=(bassDb,restDb=-70)=>Array.from({length:32},(_,i)=>i<9?bassDb:restDb);
test('a kick drum at 120 BPM is found on each hit and gives a tempo; steady sound gives no beats',()=>{
 const d=new BeatDetector();let beats=0,t=0;
 for(let bar=0;bar<16;bar++)for(let step=0;step<10;step++){t+=50;const r=d.feed(frame(step===0?-12:-40),t);if(r.beat)beats++;}
 assert.ok(beats>=14,`beats ${beats}`);assert.ok(Math.abs(d.bpm-120)<=3,`bpm ${d.bpm}`);
 const steady=new BeatDetector();let s=0;for(let i=0;i<100;i++)if(steady.feed(frame(-20),i*50).beat)s++;assert.equal(s,0);
});
test('silence and missing measurements never produce beats',()=>{
 const d=new BeatDetector();for(let i=0;i<60;i++){assert.equal(d.feed(frame(-96,-96),i*50).beat,false);assert.equal(d.feed(null,i*50+25).beat,false);}
 assert.deepEqual(bandEnergy(null),{bass:0,mid:0,high:0,overall:0});
});
test('band energy separates bass, mid and high',()=>{
 const e=bandEnergy(Array.from({length:32},(_,i)=>i>=26?-6:-90));assert.ok(e.high>.8);assert.ok(e.bass<.1);
});
