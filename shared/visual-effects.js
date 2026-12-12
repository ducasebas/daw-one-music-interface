/**
 * 3.28.7 (owner, 7 December 2026): "Bouw een now playing modus genaamd visual effects, die gaat aan de hand van het
 * playlist genre een stijl kiezen en via pcm reader op de beat gave licht show maken met animaties en effecten."
 *
 * Pure helpers, shared by the canvas and the tests:
 * - effectStyle(genres): picks a light-show style from the genres Music Assistant reports for the song.
 * - BeatDetector: finds beats in the real PCM analysis (32 bands in dBFS) by bass energy flux against a running average.
 * Nothing here invents audio: without a PCM measurement the detector reports no beats, and the canvas falls back to a
 * calm, clearly labelled animation.
 */
export const effectStyles=Object.freeze({
 // Each style: a palette (hue anchors), how hard beats hit, and which elements lead.
 pulse:{label:'Club pulse',hues:[285,190,320],flash:.55,rings:1,beams:1,particles:.6,waves:.2,speed:1.25},
 fire:{label:'Stage fire',hues:[18,40,0],flash:.7,rings:.5,beams:.8,particles:1,waves:.15,speed:1.1},
 bounce:{label:'Bass bounce',hues:[45,280,200],flash:.45,rings:.9,beams:.4,particles:.5,waves:.4,speed:1},
 smoke:{label:'Smoky lounge',hues:[32,210,265],flash:.18,rings:.25,beams:.35,particles:.3,waves:.8,speed:.6},
 aurora:{label:'Aurora',hues:[160,200,280],flash:.12,rings:.2,beams:.2,particles:.25,waves:1,speed:.45},
 confetti:{label:'Pop confetti',hues:[330,50,180],flash:.4,rings:.6,beams:.5,particles:1,waves:.3,speed:1},
 tropical:{label:'Tropical',hues:[25,150,55],flash:.35,rings:.6,beams:.5,particles:.8,waves:.5,speed:.9},
});
const rules=[
 [/(techno|house|trance|edm|electro|dance|dubstep|drum ?(and|&|n) ?bass|dnb|garage|hardstyle|synthwave)/,'pulse'],
 [/(metal|rock|punk|grunge|hardcore|emo)/,'fire'],
 [/(hip.?hop|rap|trap|r&b|rnb|funk|grime)/,'bounce'],
 [/(jazz|blues|soul|lounge|bossa|swing|chill)/,'smoke'],
 [/(classical|ambient|piano|soundtrack|score|new age|orchestral|meditation|instrumental)/,'aurora'],
 [/(latin|reggae|reggaeton|afro|salsa|samba|dancehall|caribbean|tropical)/,'tropical'],
 [/(pop|disco|k-pop|kpop|indie)/,'confetti'],
];
/** The style for a song: the first genre that matches a rule wins; no genre (or an unknown one) gives Aurora. */
export function effectStyle(genres){
 const list=(Array.isArray(genres)?genres:typeof genres==='string'?[genres]:[]).filter(g=>typeof g==='string').map(g=>g.toLowerCase());
 for(const genre of list)for(const [pattern,id] of rules)if(pattern.test(genre))return id;
 return 'aurora';
}
const power=db=>Number.isFinite(db)?Math.pow(10,Math.max(-96,Math.min(0,db))/10):0;
const level=db=>Number.isFinite(db)?Math.max(0,Math.min(1,(db+60)/60)):0;
const toDb=p=>p>0?10*Math.log10(p):-96;
/** Bass, mid and high energy (0–1) from the 32 log-spaced bands (20 Hz – 20 kHz). */
export function bandEnergy(bandsDb){
 if(!Array.isArray(bandsDb)||!bandsDb.length)return {bass:0,mid:0,high:0,overall:0};
 const n=bandsDb.length,slice=(a,b)=>bandsDb.slice(Math.floor(a*n),Math.max(Math.floor(a*n)+1,Math.floor(b*n)));
 const sum=list=>toDb(list.reduce((s,db)=>s+power(db),0));
 // About 20–150 Hz, 150 Hz – 2.5 kHz and 2.5–20 kHz.
 const bass=sum(slice(0,.29)),mid=sum(slice(.29,.7)),high=sum(slice(.7,1));
 return {bass:level(bass),mid:level(mid),high:level(high),overall:level(sum(bandsDb))};
}
/**
 * Onset detection on the bass: a beat is a rise of bass power well above its recent average, at least minGap apart.
 * Works at the measurement's own rate (about 10–20 frames per second on the Pi).
 */
export class BeatDetector{
 constructor({window=1600,ratio=1.45,minGap=180,floorDb=-52}={}){Object.assign(this,{window,ratio,minGap,floor:power(floorDb)});this.reset();}
 reset(){this.history=[];this.lastBeat=-Infinity;this.previous=0;this.bpm=null;this.intervals=[];}
 /** Feed one measurement; returns {beat, strength 0–1, bass, mid, high, overall, bpm}. */
 feed(bandsDb,now){
  const energy=bandEnergy(bandsDb);
  if(!Array.isArray(bandsDb)||!bandsDb.length){this.reset();return {...energy,beat:false,strength:0,bpm:null};}
  // Kicks lead; snare and treble onsets can carry a measured beat too.
  const n=bandsDb.length,bass=bandsDb.reduce((s,db,i)=>s+power(db)*(i<n*.29?1:i<n*.7?.5:.25),0);
  this.history=this.history.filter(h=>now-h.t<=this.window);
  const average=this.history.length?this.history.reduce((s,h)=>s+h.v,0)/this.history.length:bass;
  this.history.push({t:now,v:bass});
  const rising=bass>this.previous*1.12;this.previous=bass;
  const beat=this.history.length>=4&&rising&&bass>this.floor&&bass>average*this.ratio&&now-this.lastBeat>=this.minGap;
  let strength=0;
  if(beat){
   strength=Math.max(0,Math.min(1,(bass/Math.max(average,1e-12)-this.ratio)/2+.35));
   if(Number.isFinite(this.lastBeat)){const gap=now-this.lastBeat;if(gap<1500){this.intervals=[...this.intervals.slice(-7),gap];const sorted=[...this.intervals].sort((a,b)=>a-b);this.bpm=Math.round(60000/sorted[Math.floor(sorted.length/2)]);}}
   this.lastBeat=now;
  }
  return {...energy,beat,strength,bpm:this.bpm};
 }
}
