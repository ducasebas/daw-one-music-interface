/**
 * 3.29.6 (owner, 15 December 2026: "kunnen we nog een visualizer bedenken nu we het tempo goed hebben?" → "Allevier").
 * 3.29.7 (owner: "de beat is niet altijd 4 wartsmaat he"): the bar length is measured, not assumed.
 *
 * The locked tempo (tempo-lock.js) gives a beat grid but not where a bar starts or how long it is. Most music accents
 * the first beat of a bar in the bass. For each candidate bar length (3 and 4 beats) every grid beat's bass level is
 * added to one slot (grid index mod length), slowly forgetting older bars. The length whose loudest slot stands out
 * most is the bar; that slot is beat one. When no slot stands out (for example a kick on every beat), there is no
 * beat one: the count stays unknown and no beat is emphasised, instead of inventing a 4/4 bar. A phrase is eight bars.
 * The looks place a beat at the beat itself and learn from it half a beat later, from the bass peak around it.
 * Pure: plain numbers in, plain numbers out.
 */
export const meters=Object.freeze([4,3]),barsPerPhrase=8;
const FORGET=.9,MIN_BARS=3,CLEAR=1.2,SWITCH=1.15;

/** How much the loudest slot stands out above the average of the others (1 = not at all). */
export function accentContrast(slots){
 const best=Math.max(...slots),others=slots.reduce((sum,v)=>sum+v,0)-best,mean=others/(slots.length-1);
 return best<=0?1:mean<=0?Infinity:best/mean;
}

export class BarCounter{
 constructor(){this.reset();}
 reset(){this.epoch=(this.epoch||0)+1;this.accent=Object.fromEntries(meters.map(m=>[m,new Array(m).fill(0)]));this.beats=0;this.meter=4;this.offset=0;this.bar=0;this.lastIndex=null;this.lastCount=null;}
 /** Learn from one grid beat: its index and the bass accent around it (power, ≥ 0). Changes the bar length and beat one. */
 learn(index,bass=0){
  if(!Number.isFinite(index))return;
  const level=Number.isFinite(bass)?Math.max(0,bass):0;
  for(const m of meters){const slot=((index%m)+m)%m;this.accent[m]=this.accent[m].map((v,i)=>i===slot?v*FORGET+level:v);}
  this.beats++;
  const contrast=this.contrast();
  // Choose the bar length only after a few bars, and move to another only when it is clearly the better fit.
  if(this.beats>=4*MIN_BARS){
   const best=meters.reduce((a,b)=>contrast[b]>contrast[a]?b:a);
   if(best!==this.meter&&contrast[best]>=CLEAR&&contrast[best]>contrast[this.meter]*SWITCH){this.meter=best;this.offset=this.accent[best].indexOf(Math.max(...this.accent[best]));}
   const slots=this.accent[this.meter],loudest=slots.indexOf(Math.max(...slots));
   if(loudest!==this.offset&&slots[loudest]>slots[this.offset]*SWITCH)this.offset=loudest;
  }
 }
 contrast(){return Object.fromEntries(meters.map(m=>[m,accentContrast(this.accent[m])]));}
 /** Where a grid beat falls in the bar as known so far; call once per beat, at the beat. */
 place(index){
  if(!Number.isFinite(index))return null;
  if(this.lastIndex!==null&&(index<this.lastIndex||index-this.lastIndex>4*barsPerPhrase))this.reset();
  const m=this.meter,settled=this.beats>=4*MIN_BARS&&this.contrast()[m]>=CLEAR;
  const count=settled?((((index%m)+m)%m-this.offset)%m+m)%m+1:null;
  if(count===1&&this.lastCount!==null)this.bar++;
  this.lastIndex=index;this.lastCount=count;
  return {count,meter:settled?m:null,bar:this.bar,downbeat:count===1,phrase:count===1&&this.bar>0&&this.bar%barsPerPhrase===0,settled};
 }
 /** Learn and place in one step (the bass level belongs to this beat). */
 beat(index,bass=0){
  if(!Number.isFinite(index))return null;
  if(this.lastIndex!==null&&(index<this.lastIndex||index-this.lastIndex>4*barsPerPhrase))this.reset();
  this.learn(index,bass);return this.place(index);
 }
}
