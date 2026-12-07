const bandPattern=/^(?:EQ )?(\d{5})(?: Hz)?$/;
export function dspBandFrequency(control){const match=control?.name?.match(bandPattern);return match?Number(match[1]):null;}
/** Enum order belongs to the ALSA driver; never assume that 1 means On. */
export function dspSwitchValues(control){
 if(control?.type==='BOOLEAN')return {on:1,off:0};
 if(control?.type!=='ENUMERATED'||!Array.isArray(control.options))return null;
 const find=label=>control.options.find(o=>String(o.label).trim().toLowerCase()===label&&Number.isInteger(o.value)&&o.value>=control.min&&o.value<=control.max)?.value;
 const on=find('on'),off=find('off');return on!==undefined&&off!==undefined&&on!==off?{on,off}:null;
}
const clamp=(control,value)=>Math.max(control.min,Math.min(control.max,value));
export function dspPreset(controls,preset){
 if(!['flat','soft','warm'].includes(preset))throw Error('Unknown DSP preset');
 const equalizer=controls.find(c=>c.name==='Equalizer'),state=dspSwitchValues(equalizer);
 if(!state)throw Error('Equalizer labels are unavailable. Complete the device update to use DSP presets.');
 const warm=hz=>hz<250?0:hz<1000?-1:hz<4000?-2:-3;
 return controls.map(c=>({...c,value:c===equalizer?state.on:dspBandFrequency(c)!==null?clamp(c,preset==='soft'?-3:preset==='warm'?warm(dspBandFrequency(c)):0):c.value}));
}
/** Warm defaults without gain boost; preserve unknown enum metadata. */
export function resetDspControls(controls){
 if(dspSwitchValues(controls.find(c=>c.name==='Equalizer')))return dspPreset(controls,'warm');
 return controls.map(c=>({...c,value:c.name==='Equalizer'?(dspSwitchValues(c)?.on??c.value):dspBandFrequency(c)!==null?clamp(c,0):c.value}));
}
/** First setup may initialize a neutral EQ, but never replace a custom curve. */
export function startingDspControls(controls,choice='warm'){
 if(choice==='keep'||controls.some(c=>dspBandFrequency(c)!==null&&c.value!==0))return controls;
 return dspPreset(controls,choice);
}
export function dspControlLabel(control){const hz=dspBandFrequency(control);return hz===null?control.name:hz>=1000?`${Number((hz/1000).toFixed(2))} kHz`:`${hz} Hz`;}
/** Ordinary tone controls use relative balance with cuts only. A broad bass adjustment
 * must not stack positive per-band boosts and repeatedly lower the channel gains.
 * Advanced EQ keeps the manager's existing positive-gain headroom protection. */
export const soundDefaults=Object.freeze({preset:'warm',bass:0,treble:0,loudness:false});
export function soundSettings(input={}){
 const v=input&&typeof input==='object'?input:{};const step=n=>Number.isFinite(n)?Math.max(-6,Math.min(6,Math.round(n))):0;
 return {preset:['flat','soft','warm'].includes(v.preset)?v.preset:soundDefaults.preset,bass:step(v.bass),treble:step(v.treble),loudness:v.loudness===true};
}
export function soundCurve(controls,input){
 const sound=soundSettings(input),base=dspPreset(controls,sound.preset);
 const shaped=base.map(c=>{const hz=dspBandFrequency(c);if(hz===null)return c;
  const offset=(hz<250?sound.bass:0)+(hz>=4000?sound.treble:0)+(sound.loudness?(hz<150?3:hz>=8000?2:0):0);
  return {...c,value:clamp(c,c.value+offset)};});
 const peak=Math.max(0,...shaped.filter(c=>dspBandFrequency(c)!==null).map(c=>c.value));
 return shaped.map(c=>dspBandFrequency(c)!==null?{...c,value:clamp(c,c.value-peak)}:/^Channel (Left|Right) Gain$/.test(c.name)?{...c,value:controls.find(v=>v.id===c.id).value}:c);
}
