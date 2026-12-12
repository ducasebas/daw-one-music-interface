import test from 'node:test';
import assert from 'node:assert/strict';
import {BeatDetector} from '../shared/visual-effects.js';
import {FrameCadence,RetroSignal,retroBudget,retroSize} from '../shared/retro-effects.js';
const bands=(kick=false,part='bass')=>Array.from({length:32},(_,i)=>kick&&(part==='bass'?i<9:i>=12)?-10:-45);
const audio=(stamp,kick=false,extra={})=>({enabled:true,status:'pcm',playerId:'local',measurement:{capturedAt:stamp,bandsDb:bands(kick)},...extra});

test('ordinary rAF jitter retains the chosen frame cadence, with no catch-up burst after a stall',()=>{
 for(const [fps,expected] of [[60,600],[30,300],[20,200]]){const clock=new FrameCadence(fps);let count=0;for(let i=0;i<600;i++)if(clock.due(i*1000/60+(i%3)*.07))count++;assert.ok(Math.abs(count-expected)<=1,`${fps}: ${count}`);assert.equal(clock.due(20000),true);assert.equal(clock.due(20000.1),false);}
});
test('render budgets preserve aspect ratio and bound large/dense displays; reduced motion is static',()=>{
 for(const options of [{},{lowPower:true},{legacy:true}]){const b=retroBudget(options),s=retroSize(5120,3200,b);assert.ok(s.width<=b.maxWidth&&s.height<=b.maxHeight);assert.ok(Math.abs(s.width/s.height-1.6)<.01);}
 assert.deepEqual(retroSize(1280,800,retroBudget()),{width:960,height:600});assert.equal(retroBudget({reduced:true}).fps,0);
});
for(const bpm of [90,120,150,180])test(`measured bass and snare pulses retain ${bpm} BPM at the capture clock`,()=>{
 for(const part of ['bass','snare']){const d=new BeatDetector();let count=0;const interval=60000/bpm;
  for(let i=0;i<240;i++){const t=i*50,phase=t%interval,kick=phase<50;const r=d.feed(bands(kick,part),t);if(r.beat)count++;}
  assert.ok(count>=Math.floor(12000/interval)-3,`${part}: ${count}`);assert.ok(Math.abs(d.bpm-bpm)<=10,`${part}: ${d.bpm}`);
 }
});
test('steady levels and small measurement noise never create a rhythmic pulse',()=>{
 const d=new BeatDetector();for(let i=0;i<200;i++)assert.equal(d.feed(Array(32).fill(-25+Math.sin(i)*.1),i*50).beat,false);
});
test('presentation correction delays the same measured onset and duplicates never fire it twice',()=>{
 const s=new RetroSignal(),hits=[];for(let t=0;t<4000;t+=25){if(t%50===0){const value=audio(t,t%500===0);assert.equal(s.push(value,t),true);assert.equal(s.push(value,t),false);}const r=s.sample(t,{screenDelayMs:200,visualizerTrimMs:-25});if(r.beat){hits.push(t);assert.equal(s.sample(t,{}).beat,false);}}
 assert.ok(hits.length>=6);for(const t of hits)assert.equal(t%500,175);
});
test('disabled, silent, missing and stale PCM clears beat history and does not invent a tempo',()=>{
 for(const value of [{status:'disabled',enabled:false,measurement:null},{status:'offline'},audio(1000,false,{status:'silence',measurement:{capturedAt:1000,silent:true,bandsDb:bands()}})]){const s=new RetroSignal();s.push(value,0);const r=s.sample(0,{});assert.equal(r.beat,false);assert.equal(r.bpm,null);}
 const s=new RetroSignal();s.push(audio(0),0);assert.equal(s.sample(0,{}).live,true);assert.equal(s.sample(1001,{}).live,false);assert.equal(s.current.bpm,null);
});
test('source changes and backward capture clocks reset history and keep the queue bounded',()=>{
 const s=new RetroSignal();for(let t=0;t<10000;t+=10)s.push(audio(t,t%500===0),t);assert.ok(s.queue.frames.length<=128);s.sample(9990,{});s.push(audio(12000,true),10000,'other');assert.equal(s.sample(10000,{}).beat,false);assert.equal(s.current.bpm,null);s.push(audio(5,true),10010,'other');assert.equal(s.sample(10010,{}).beat,false);
 s.clear();assert.equal(s.queue.frames.length,0);assert.equal(s.sample(10011,{}).live,false);
});
