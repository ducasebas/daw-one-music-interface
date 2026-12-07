/**
 * 3.28.3 (owner, 7 December 2026: the local volume sounded muted at 46 %): a natural volume scale for the local
 * amplifier. The device manager keeps its own linear step (0–100 → raw 43…103, about 0.6 dB per step, raw 103 =
 * 0 dB, 1 dB per raw step); only the server translates. The wall percentage follows an audio taper:
 * level dB = 40·log10(percent / 100), so 50 % ≈ −12 dB and 25 % ≈ −24 dB, with the manager's −60 dB floor.
 * Nothing changes the amplifier when this ships: the manager keeps the same stored step, only its label changes.
 */
export const ampFloorRaw=43,ampUnityRaw=103,ampStep=.6;
const ampRaw=step=>step===0?0:ampFloorRaw+Math.floor(step*ampStep);
/** Wall percentage (0–100) → device-manager step (0–100). 0 stays silence. */
export function ampStep_(percent){
 if(!Number.isFinite(percent)||percent<=0)return 0;
 const p=Math.min(100,percent),db=Math.max(ampFloorRaw-ampUnityRaw,40*Math.log10(p/100)),target=ampUnityRaw+Math.round(db);
 // The smallest manager step whose raw value reaches the target, never past 100.
 let step=Math.max(1,Math.ceil((target-ampFloorRaw)/ampStep));
 while(step>1&&ampRaw(step-1)>=target)step--;
 return Math.min(100,step);
}
/** Device-manager step (0–100) → wall percentage (0–100). */
export function ampPercent(step){
 if(!Number.isFinite(step)||step<=0)return 0;
 const raw=ampRaw(Math.min(100,Math.round(step)));
 return Math.max(1,Math.min(100,Math.round(100*10**((raw-ampUnityRaw)/40))));
}
export {ampStep_ as ampStepFor};
