import {BeatDetector} from './visual-effects.js';
import {MeasurementDelay,visualizerDelay} from './presentation-timing.js';
import {TempoLock} from './tempo-lock.js';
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
/** Same bounded presentation delay as the meters; consumes each frame once. Since 3.29.5 the tempo is locked once per
 * track (TempoLock): the beats then follow that fixed grid, nudged into phase by the measured onsets, also between two
 * measurements, and the BPM shown no longer wanders. Before the lock the measured onsets drive the scene as before. */
export class RetroSignal{
 constructor(memory=null){this.queue=new MeasurementDelay();this.detector=new BeatDetector();this.tempo=new TempoLock(memory);this.clear();}
 /** Pauses, seeks and gaps forget the measured history and the beat position, never the locked tempo of the track. */
 clear(){this.queue.clear();this.detector.reset();this.tempo.realign();this.lastStamp=null;this.lastArrival=-Infinity;this.sampledAt=null;this.current={bass:0,mid:0,high:0,overall:0,bpm:this.shownBpm()};this.live=false;}
 setTrack(key){this.tempo.setTrack(key||null);}
 shownBpm(){return this.tempo?.locked?Math.round(this.tempo.bpm):null;}
 push(audio,now,key=''){
  if(!['pcm','silence'].includes(audio?.status)||audio.enabled===false||!Array.isArray(audio.measurement?.bandsDb)||!audio.measurement.bandsDb.length){this.clear();return false;}
  const previous=this.queue.source,stamp=this.queue.lastStamp,accepted=this.queue.push(audio,now,key);
  if(accepted){
   // Another player is other music: forget its tempo (the next setTrack looks it up again). A queue emptied by a pause is not.
   if(previous!=null&&previous!==this.queue.source){this.tempo.track=null;this.tempo.reset();}
   if(previous!==this.queue.source||typeof stamp==='number'&&this.queue.lastStamp<stamp){this.detector.reset();this.tempo.realign();this.lastStamp=null;this.sampledAt=null;this.current={bass:0,mid:0,high:0,overall:0,bpm:null};this.live=false;}
   this.lastArrival=now;
  }
  return accepted;
 }
 sample(now,timing){
  if(now-this.lastArrival>1000){this.clear();return {...this.current,live:false,beat:false,strength:0};}
  const audio=this.queue.read(now,visualizerDelay(timing)),m=audio?.measurement;
  if(!m)return {...this.current,live:false,beat:false,strength:0};
  const stamp=m.capturedAt??m.sourceUpdatedAt;
  if(stamp===this.lastStamp){
   // Between measurements the locked grid keeps its own time, so a beat lands on the right frame instead of the next measurement.
   const clock=Number.isFinite(stamp)&&this.sampledAt!==null?stamp+(now-this.sampledAt):null,beat=clock!==null&&this.tempo.beatAt(clock);
   return {...this.current,live:this.live,beat,strength:beat?this.gridStrength():0,index:beat?this.tempo.lastBeat:null};
  }
  this.lastStamp=stamp;this.sampledAt=now;this.live=true;
  const at=Number.isFinite(stamp)?stamp:now,value=this.detector.feed(m.silent?null:m.bandsDb,at);
  if(value.beat){this.tempo.onset(at);this.lastStrength=value.strength;}
  if(this.tempo.locked){const beat=this.tempo.beatAt(at);this.current={...value,beat,strength:beat?this.gridStrength():0,bpm:this.shownBpm(),index:beat?this.tempo.lastBeat:null};}
  else this.current={...value,bpm:null,index:null};
  return {...this.current,live:true};
 }
 gridStrength(){return Math.max(.45,Math.min(1,this.lastStrength??.6));}
}
