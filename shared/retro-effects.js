import {BeatDetector} from './visual-effects.js';
import {MeasurementDelay,visualizerDelay} from './presentation-timing.js';
/** Fixed work budgets independent of display pixel ratio. */
export function retroBudget({lowPower=false,legacy=false,reduced=false}={}){
 return {fps:reduced?0:legacy?20:lowPower?30:60,maxWidth:legacy?560:lowPower?720:960,maxHeight:legacy?350:lowPower?450:600};
}
export function retroSize(width,height,budget){
 const scale=Math.min(1,budget.maxWidth/Math.max(1,width),budget.maxHeight/Math.max(1,height));
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
/** Keep deadlines on cadence; rounding each rAF interval loses whole frames. */
export class FrameCadence{
 constructor(fps){this.interval=1000/fps;this.next=0;}
 due(now){if(now+.5<this.next)return false;this.next=this.next?this.next+this.interval:now+this.interval;if(this.next<now-this.interval)this.next=now+this.interval;return true;}
}
/** Same bounded presentation delay as the meters; consumes each frame once. */
export class RetroSignal{
 constructor(){this.queue=new MeasurementDelay();this.detector=new BeatDetector();this.clear();}
 clear(){this.queue.clear();this.detector.reset();this.lastStamp=null;this.lastArrival=-Infinity;this.current={bass:0,mid:0,high:0,overall:0,bpm:null};this.live=false;}
 push(audio,now,key=''){
  if(!['pcm','silence'].includes(audio?.status)||audio.enabled===false||!Array.isArray(audio.measurement?.bandsDb)||!audio.measurement.bandsDb.length){this.clear();return false;}
  const previous=this.queue.source,stamp=this.queue.lastStamp,accepted=this.queue.push(audio,now,key);
  if(accepted){if(previous!==this.queue.source||typeof stamp==='number'&&this.queue.lastStamp<stamp){this.detector.reset();this.lastStamp=null;this.current={bass:0,mid:0,high:0,overall:0,bpm:null};this.live=false;}this.lastArrival=now;}
  return accepted;
 }
 sample(now,timing){
  if(now-this.lastArrival>1000){this.clear();return {...this.current,live:false,beat:false,strength:0};}
  const audio=this.queue.read(now,visualizerDelay(timing)),m=audio?.measurement;
  if(!m)return {...this.current,live:false,beat:false,strength:0};
  const stamp=m.capturedAt??m.sourceUpdatedAt;
  if(stamp===this.lastStamp)return {...this.current,live:this.live,beat:false,strength:0};
  this.lastStamp=stamp;this.live=true;
  const value=this.detector.feed(m.silent?null:m.bandsDb,Number.isFinite(stamp)?stamp:now);this.current=value;
  return {...value,live:true};
 }
}
