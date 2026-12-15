import {voicingCut} from './automatic-dsp.js';
import {dspBandFrequency,dspSwitchValues} from './dsp-settings.js';
// 3.28.9: automatic sound only turns bands down, so a voicing also sounds a little quieter overall. This estimates how
// much, for pink-noise-like music weighted by how sensitive hearing is per band (A-weighting). An estimate, not a
// measurement: it never changes the sound and it is never used to raise a level.
const bands=[25,40,63,100,160,250,400,630,1000,1600,2500,4000,6300,10000,16000];
const aWeight=hz=>{const f2=hz*hz;const r=(12194**2*f2*f2)/((f2+20.6**2)*Math.sqrt((f2+107.7**2)*(f2+737.9**2))*(f2+12194**2));return 20*Math.log10(r)+2;};
export function voicingLevelDrop(profile,strength){
 try{let all=0,kept=0;for(const hz of bands){const w=10**(aWeight(hz)/10);all+=w;kept+=w*10**(voicingCut(hz,profile,strength)/10);}return Math.round(-10*Math.log10(kept/all)*10)/10+0;}catch{return null;}
}

/**
 * 3.29.2 (owner, 15 December 2026: "Verder lijkt volume nog steeds sterk af te nemen bij instellen warme klank dsp"):
 * the same estimate for the EQ the amplifier actually reports, so a manual Warm or Soft sound is made up like automatic
 * sound. Each estimate band takes the nearest amplifier band. An EQ that is switched off changes nothing.
 */
export function curveLevelDrop(controls){
 try{
  if(!Array.isArray(controls))return 0;
  const eq=controls.find(c=>c?.name==='Equalizer'),sw=eq?dspSwitchValues(eq):null;if(sw&&eq.value!==sw.on)return 0;
  const points=controls.map(c=>[dspBandFrequency(c),c?.value]).filter(([hz,v])=>hz!==null&&Number.isFinite(v));if(!points.length)return 0;
  const at=hz=>points.reduce((best,p)=>Math.abs(Math.log(p[0]/hz))<Math.abs(Math.log(best[0]/hz))?p:best)[1];
  let all=0,kept=0;for(const hz of bands){const w=10**(aWeight(hz)/10);all+=w;kept+=w*10**(at(hz)/10);}
  return Math.max(0,Math.round(-10*Math.log10(kept/all)*10)/10)+0;
 }catch{return 0;}
}
