import test from 'node:test';
import assert from 'node:assert/strict';
import {TempoLock,estimateTempo,tempoMemory} from '../shared/tempo-lock.js';
import {RetroSignal} from '../shared/retro-effects.js';
// Deterministic pseudo-random numbers, so jitter and dropped beats are the same on every run.
const random=seed=>()=>((seed=Math.imul(seed^seed>>>15,2246822519)+1013904223>>>0)/4294967296);
function onsets(bpm,ms,{jitter=15,drop=.2,extra=.15,offset=0,seed=7}={}){
 const r=random(seed),P=60000/bpm,out=[];
 for(let t=offset;t<ms;t+=P){if(r()>drop)out.push(t+(r()-.5)*2*jitter);if(r()<extra)out.push(t+P*(.3+r()*.4));}
 return out.sort((a,b)=>a-b);
}
const memoryStore=()=>{const data={};return {getItem:k=>data[k]??null,setItem:(k,v)=>{data[k]=v;}};};
test('3.29.5: one tempo per track from jittery, incomplete onsets, and it does not wander afterwards',()=>{
 for(const bpm of [92,118,128,140,174]){
  const lock=new TempoLock();lock.setTrack('song');let lockedAt=null,seen=new Set();
  for(const t of onsets(bpm,60000,{seed:bpm})){lock.onset(t);if(lock.locked){lockedAt??=t;seen.add(Math.round(lock.bpm));}}
  assert.ok(lock.locked,`locks at ${bpm}`);assert.ok(lockedAt<15000,`locks within 15 s at ${bpm} (${lockedAt})`);
  assert.equal(seen.size,1,`one tempo for the whole track at ${bpm}: ${[...seen]}`);assert.ok([1,.5,2].some(r=>Math.abs(lock.bpm-bpm*r)<=1.5),`${lock.bpm} ≈ ${bpm} (or half/double for very fast music)`);
 }
});
test('3.29.5: half and double tempo resolve to the danceable one',()=>{
 const e=estimateTempo(onsets(128,20000,{drop:.5,extra:0,seed:3}).filter((_,i)=>i%2===0));assert.ok(Math.abs(e.bpm-128)<=1.5||Math.abs(e.bpm-64*2)<=1.5,String(e.bpm));
});
test('3.29.5: after the lock the PCM onsets only steer the beat moment, once per grid beat',()=>{
 const lock=new TempoLock();lock.setTrack('a');for(const t of onsets(120,12000,{jitter:5,drop:0,extra:0}))lock.onset(t);assert.ok(lock.locked);
 // The music arrives 80 ms later than the grid: a few onsets pull the grid along without touching the tempo.
 const before=lock.bpm;for(let t=12080;t<20000;t+=500)lock.onset(t);assert.equal(lock.bpm,before);
 const error=((20080-lock.phase)%500+750)%500-250;assert.ok(Math.abs(error)<10,`phase follows (${error})`);
 let beats=0;for(let t=20000;t<25000;t+=16)if(lock.beatAt(t))beats++;assert.ok(beats>=9&&beats<=11,String(beats));
});
test('3.29.5: a remembered tempo starts the next play locked; a real tempo change unlocks and forgets it',()=>{
 const store=memoryStore(),memory=tempoMemory(store),lock=new TempoLock(memory);lock.setTrack('song');for(const t of onsets(124,20000,{seed:11}))lock.onset(t);assert.ok(lock.locked);
 const again=new TempoLock(tempoMemory(store));again.setTrack('song');assert.ok(again.locked);assert.ok(Math.abs(again.bpm-124)<=1.5);
 again.setTrack('other');assert.equal(again.locked,false);
 again.setTrack('song');for(const t of onsets(97,30000,{jitter:3,drop:0,extra:0,offset:130}))again.onset(t);
 assert.ok(!again.locked||Math.abs(again.bpm-97)<=1.5,'a different tempo is measured again');assert.ok(tempoMemory(store).get('song')===undefined||Math.abs(tempoMemory(store).get('song')-97)<=1.5);
});
test('3.29.5: storage that is missing or throws never breaks the tempo memory',()=>{
 const broken={getItem(){throw new Error('blocked');},setItem(){throw new Error('blocked');}};
 const memory=tempoMemory(broken);memory.set('x',120);assert.equal(memory.get('x'),120);assert.equal(tempoMemory(null).get('x'),undefined);
 const small=tempoMemory(memoryStore(),2);small.set('a',100);small.set('b',110);small.set('c',120);assert.equal(small.get('a'),undefined);assert.equal(small.get('c'),120);
});
test('3.29.5: the retro signal keeps its locked BPM through a pause and shows no tempo before the lock',()=>{
 const bands=loud=>Array.from({length:32},(_,i)=>i<9?(loud?-8:-40):-45);
 const s=new RetroSignal();s.setTrack('song');let shown=new Set(),early=null;
 for(let t=0;t<20000;t+=50){const beat=t%500===0;s.push({status:'pcm',enabled:true,matchesSelected:true,measurement:{capturedAt:t,bandsDb:bands(beat)}},t,'k');const r=s.sample(t,{});if(t<4000&&r.bpm!==null)early=r.bpm;if(r.bpm!==null)shown.add(r.bpm);}
 assert.equal(early,null);assert.deepEqual([...shown],[120]);
 s.clear();assert.equal(s.current.bpm,120);assert.equal(s.shownBpm(),120);
});
