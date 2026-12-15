/**
 * 3.29.5 (owner, 15 December 2026: "de animatie verspringt steeds van bpm, bedenk of een slimme oplossing om in een keer
 * bpm van het nummer te verkrijgen en daar vervolgens met pcm stream op te syncen").
 *
 * One tempo per track instead of a running median of the last few beats:
 * 1. Collect the onsets the PCM beat detector finds for this track (they survive pauses, seeks and measurement gaps).
 * 2. Score every tempo from 70 to 180 BPM against all onset-to-onset intervals up to 2.6 s (multiples of a beat count
 *    too), with a mild preference around 120 BPM so half/double tempo does not flip. Once one tempo clearly wins
 *    (enough onsets over enough time) it is locked for the track and remembered, so the next play starts locked.
 * 3. After the lock the PCM onsets only steer the beat moment (a phase-locked loop): an onset near the grid pulls the
 *    grid a quarter of the way; an onset far from it is ignored. The tempo itself does not move.
 * Only when most of the last 24 onsets miss the grid (a real tempo change; at an unrelated tempo about a quarter land on it
 * by chance) does it unlock and estimate again.
 * Pure: no timers or DOM, so it can be tested with plain numbers.
 */
export const tempoRange={min:70,max:180};
const STEP=.5,MAX_GAP=2600,LOCK_ONSETS=16,LOCK_SPAN=8000,LOCK_MARGIN=1.12,PULL=.25,WINDOW=.22,ON_GRID=.12,CHECK=24,MIN_HITS=.35;

/** Score of each candidate tempo for these onset times (ms); exported for tests. */
export function tempoScores(onsets){
 const intervals=[];
 for(let i=0;i<onsets.length;i++)for(let j=i+1;j<onsets.length;j++){const d=onsets[j]-onsets[i];if(d>MAX_GAP)break;if(d>=150)intervals.push(d);}
 const scores=[];
 for(let bpm=tempoRange.min;bpm<=tempoRange.max;bpm+=STEP){
  const period=60000/bpm,tolerance=Math.max(18,period*.04);let score=0;
  for(const d of intervals){const k=Math.round(d/period);if(k<1||k>4)continue;const error=d-k*period;score+=Math.exp(-(error*error)/(2*tolerance*tolerance))/k;}
  // Gentle prior around 120 BPM (one octave ≈ ×0.8), so 60/120/240 resolve to the danceable one.
  const octave=Math.log2(bpm/120);scores.push({bpm,score:score*Math.exp(-(octave*octave)/(2*.7*.7))});
 }
 return scores;
}
/** The winning tempo and how clearly it wins against the best tempo that is not a near neighbour or a harmonic of it. */
export function estimateTempo(onsets){
 if(onsets.length<4)return null;
 const scores=tempoScores(onsets),best=scores.reduce((a,b)=>b.score>a.score?b:a);
 if(!(best.score>0))return null;
 const related=bpm=>[1,2,.5,3,1/3,1.5,2/3].some(r=>Math.abs(bpm/(best.bpm*r)-1)<.04);
 const rival=scores.filter(s=>!related(s.bpm)).reduce((a,b)=>b.score>a.score?b:a,{score:0});
 return {bpm:best.bpm,confidence:rival.score>0?best.score/rival.score:Infinity};
}
export class TempoLock{
 constructor(memory=null){this.memory=memory;this.track=null;this.reset();}
 reset(){this.onsets=[];this.bpm=null;this.locked=false;this.phase=null;this.recent=[];this.lastBeat=null;}
 /** A new track: start over, or start locked when this track's tempo is remembered. */
 setTrack(key){
  if(key===this.track)return;this.track=key;this.reset();
  const known=key&&this.memory?.get(key);if(Number.isFinite(known)&&known>=tempoRange.min&&known<=tempoRange.max){this.bpm=known;this.locked=true;}
 }
 /** Pauses, seeks and gaps keep the tempo but forget where the beat was. */
 realign(){this.phase=null;this.lastBeat=null;this.recent=[];}
 get period(){return this.bpm?60000/this.bpm:null;}
 /** Feed one detected onset (time in ms on the measurement clock). */
 onset(t){
  if(!Number.isFinite(t))return;
  if(!this.locked){
   this.onsets=[...this.onsets.filter(o=>t-o<=30000),t];
   const span=this.onsets.length?t-this.onsets[0]:0;
   if(this.onsets.length>=LOCK_ONSETS&&span>=LOCK_SPAN){const e=estimateTempo(this.onsets);if(e&&e.confidence>=LOCK_MARGIN){this.bpm=e.bpm;this.locked=true;this.phase=t;this.recent=[];if(this.track)this.memory?.set(this.track,e.bpm);}}
   return;
  }
  const P=this.period;
  if(this.phase===null){this.phase=t;return;}
  const error=((t-this.phase)%P+P*1.5)%P-P/2;
  if(Math.abs(error)<=P*WINDOW)this.phase+=error*PULL;
  this.recent=[...this.recent.slice(1-CHECK),Math.abs(error)<=P*ON_GRID];
  if(this.recent.length>=CHECK&&this.recent.filter(Boolean).length/this.recent.length<MIN_HITS){this.memory?.delete?.(this.track);this.reset();this.onsets=[t];}
 }
 /** True once per grid beat between the previous call and `t` (the same clock as the onsets). */
 beatAt(t){
  if(!this.locked||this.phase===null||!Number.isFinite(t))return false;
  const P=this.period,index=Math.floor((t-this.phase)/P);
  if(this.lastBeat===null){this.lastBeat=index;return false;}
  if(index>this.lastBeat){this.lastBeat=index;return true;}
  return false;
 }
}
/** A small remembered-tempo store per track; storage may be missing or throw (private window, tests). */
export function tempoMemory(storage,limit=400,name='tunebox.tempo.v1'){
 let map=new Map();
 try{const saved=JSON.parse(storage?.getItem(name)||'[]');if(Array.isArray(saved))map=new Map(saved.filter(e=>Array.isArray(e)&&typeof e[0]==='string'&&Number.isFinite(e[1])));}catch{}
 const save=()=>{try{storage?.setItem(name,JSON.stringify([...map].slice(-limit)));}catch{}};
 return {
  get:key=>map.get(key),
  set:(key,bpm)=>{map.delete(key);map.set(key,bpm);while(map.size>limit)map.delete(map.keys().next().value);save();},
  delete:key=>{if(map.delete(key))save();},
 };
}
