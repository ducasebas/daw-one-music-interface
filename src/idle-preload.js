/**
 * 3.30.5 (owner, 29 December 2026: "kunnen we niet wat dingen preloaden bij lage cpu utilisatie?"): when the panel has
 * nothing to do, fetch and parse what the next tap will probably need, so opening it does not stutter:
 *  - the Settings code (loaded on the first tap until now), the source setup and the album back side;
 *  - the artwork of the waiting songs in the queue (next songs first), so a skip or the queue page shows covers at once.
 * One small job per idle period (requestIdleCallback), never during an install, while sleeping or with the panel's
 * low-power profile, and a job only starts when the browser reports at least 12 ms of free time.
 */
const modules=[
 ()=>import('./DeferredPanels.jsx').then(m=>m.SettingsPages.preload()),
 ()=>import('./SourceSetup.jsx'),
 ()=>import('./SetupJourneys.jsx'),
];
const done=new Set(),decoded=new Set();
let queue=[],handle=0;
const idle=typeof requestIdleCallback==='function'?requestIdleCallback:(fn=>setTimeout(()=>fn({timeRemaining:()=>0,didTimeout:true}),2000));
const cancel=typeof cancelIdleCallback==='function'?cancelIdleCallback:clearTimeout;
function step(deadline){
 handle=0;
 if(!queue.length)return;
 if(deadline.timeRemaining()<12){schedule();return;}
 const job=queue.shift();
 Promise.resolve().then(job).catch(()=>{}).finally(()=>{if(queue.length)schedule();});
}
// 3.30.9: never in the first 10 s after start: the first screen and its data come first (and the Pi starts calmer).
export const preloadAfterMs=10000;
let waiting=0;
function schedule(){
 if(handle||waiting)return;
 const now=typeof performance!=='undefined'?performance.now():preloadAfterMs;
 if(now<preloadAfterMs){waiting=setTimeout(()=>{waiting=0;if(queue.length)schedule();},preloadAfterMs-now);return;}
 handle=idle(step,{timeout:8000});
}
function artJob(src){return ()=>{if(decoded.has(src))return;if(decoded.size>300)decoded.clear();decoded.add(src);const img=new Image();img.decoding='async';img.src=src;return img.decode?.().catch(()=>{});};}
/** Plan the idle work; call again when the queue changes. `busy` stops everything (install, sleep, low power). */
export function preloadWhenIdle({busy,artwork=[]}){
 if(busy){queue=[];if(handle){cancel(handle);handle=0;}if(waiting){clearTimeout(waiting);waiting=0;}return;}
 queue=[
  ...modules.map((load,i)=>done.has(i)?null:()=>{done.add(i);return load();}).filter(Boolean),
  ...artwork.filter(src=>typeof src==='string'&&src.startsWith('/api/artwork/')&&!decoded.has(src)).slice(0,24).map(artJob),
 ];
 if(queue.length)schedule();
}
