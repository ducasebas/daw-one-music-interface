/** What an owner can expect from an update, from the device's own data only. */
export const updateExpectations=Object.freeze([
 'Music on this TuneBox pauses and stays paused afterwards. Other rooms keep playing.',
 'The screen stays dim during installation. It may briefly flicker, dim further or go dark while display services restart. Keep the power connected.',
 'After the update passes its startup check, TuneBox shows a restart countdown and reboots. Keep the power connected. If automatic system updates are disabled, a manual restart may be needed.',
 'Your settings and Music Assistant configuration are kept.',
 'If the new version does not start correctly, TuneBox automatically returns to the previous version.',
]);
const activePhases=['downloading','verifying','preparing','installing','restarting','checking-health','rolling-back'];
/** Elapsed time and an estimate from this device's previous installs (median of the last five). */
export function updateTiming(info,now=Date.now()){
 const started=Date.parse(info?.startedAt),typical=Number.isInteger(info?.typicalSeconds)&&info.typicalSeconds>0?info.typicalSeconds:null;
 // 3.28.11 (owner, 9 December 2026: "de timer van de installatietijd verifieren"): the device's elapsedMs is measured on
 // its own uptime when the status was read. Keep counting from that reading each second, also while the services
 // restart and no new status arrives, instead of standing still until the next poll.
 const since=Number.isFinite(info?.receivedAt)?Math.max(0,now-info.receivedAt):0;
 const elapsed=activePhases.includes(info?.status)?Number.isFinite(info?.elapsedMs)?Math.max(0,Math.round((info.elapsedMs+since)/1000)):Number.isFinite(started)?Math.max(0,Math.round((now-started)/1000)):null:null;
 return {elapsedSeconds:elapsed,typicalSeconds:typical,remainingSeconds:typical&&elapsed!==null&&elapsed<typical?typical-elapsed:null};
}
export const formatDuration=seconds=>{if(!Number.isFinite(seconds))return '';const whole=Math.max(0,Math.round(seconds)),m=Math.floor(whole/60),s=whole%60;return m?`${m}:${String(s).padStart(2,'0')} min`:`${s} s`;};
/** Release notes as short list items: "Label — sentence. Sentence." → sentences. */
export function changelogItems(notes){
 const text=String(notes||'').includes(' — ')?String(notes).split(' — ').slice(1).join(' — '):String(notes||'');
 return text.split(/(?<=[.!?])\s+(?=[A-Z“"‘'(])/).map(s=>s.trim()).filter(Boolean).slice(0,12);
}
