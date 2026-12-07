import {soundCurve,soundSettings} from '../shared/dsp-settings.js';
import {dspBandFrequency} from '../shared/dsp-settings.js';

const bands=controls=>(Array.isArray(controls)?controls:[]).filter(c=>dspBandFrequency(c)!==null);
const same=(curve,controls)=>bands(curve).every(c=>controls.find(v=>v.id===c.id)?.value===c.value);

/**
 * 3.28.3 (owner, 7 December 2026: the saved tone said Bass +3 while the amplifier's EQ read back 0): the simple tone
 * controls start from what the EQ really does. Returns the saved tone when it matches the read-back bands; otherwise
 * the closest tone that produces exactly those bands (`corrected`); otherwise the saved tone marked `custom` (the EQ
 * was changed in the advanced controls), so nothing old is re-applied without the user choosing a tone.
 * Channel gains are never part of the comparison: tone settings do not touch them.
 */
export function readbackSound(controls,stored){
  const saved=soundSettings(stored);
  if(!bands(controls).length)return {sound:saved,state:'unknown'};
  if(same(soundCurve(controls,saved),controls))return {sound:saved,state:'matched'};
  let best=null;
  for(const preset of [saved.preset,...['flat','soft','warm'].filter(p=>p!==saved.preset)])
    for(const loudness of [saved.loudness,!saved.loudness])
      for(let bass=-6;bass<=6;bass++)for(let treble=-6;treble<=6;treble++){
        const sound=soundSettings({preset,bass,treble,loudness});
        if(!same(soundCurve(controls,sound),controls))continue;
        // The curve is normalized, so equal boosts (e.g. warm + treble +3) can read back as flat too: prefer the tone
        // with the fewest knobs moved, then the one closest to what was saved.
        const distance=4*(Math.abs(bass)+Math.abs(treble))+(preset===saved.preset?0:5)+(loudness===saved.loudness?0:10)+Math.abs(bass-saved.bass)+Math.abs(treble-saved.treble);
        if(!best||distance<best.distance)best={sound,distance};
      }
  return best?{sound:best.sound,state:'corrected'}:{sound:saved,state:'custom'};
}
