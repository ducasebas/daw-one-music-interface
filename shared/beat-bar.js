/**
 * 3.29.6 (owner, 15 December 2026: "kunnen we nog een visualizer bedenken nu we het tempo goed hebben?" → "Allevier").
 *
 * The locked tempo (tempo-lock.js) gives a beat grid but not where a bar starts. Most music accents the first beat of a
 * bar in the bass, so each grid beat's bass level is added to one of four slots (grid index mod 4), slowly forgetting
 * older bars. The loudest slot is beat one. A phrase is eight bars. Pure: plain numbers in, plain numbers out.
 */
export const beatsPerBar=4,barsPerPhrase=8;
const FORGET=.9,MIN_BARS=2;
export class BarCounter{
 constructor(){this.reset();}
 reset(){this.accent=new Array(beatsPerBar).fill(0);this.beats=0;this.offset=0;this.bar=0;this.lastIndex=null;}
 /** Feed one grid beat (its grid index and the bass level 0..1 at that moment); returns where it falls in the bar. */
 beat(index,bass=0){
  if(!Number.isFinite(index))return null;
  if(this.lastIndex!==null&&(index<this.lastIndex||index-this.lastIndex>beatsPerBar*barsPerPhrase))this.reset();
  const slot=((index%beatsPerBar)+beatsPerBar)%beatsPerBar;
  this.accent=this.accent.map((value,i)=>i===slot?value*FORGET+Math.max(0,Math.min(1,bass||0)):value);
  this.beats++;
  // Settle on beat one after two bars, and only move it when another slot is clearly louder (avoids flicker).
  if(this.beats>=beatsPerBar*MIN_BARS){const best=this.accent.indexOf(Math.max(...this.accent));if(best!==this.offset&&this.accent[best]>this.accent[this.offset]*1.15)this.offset=best;}
  const count=((slot-this.offset)%beatsPerBar+beatsPerBar)%beatsPerBar+1;
  if(this.lastIndex!==null&&count===1)this.bar++;
  this.lastIndex=index;
  return {count,bar:this.bar,downbeat:count===1,phrase:count===1&&this.bar>0&&this.bar%barsPerPhrase===0,settled:this.beats>=beatsPerBar*MIN_BARS};
 }
}
