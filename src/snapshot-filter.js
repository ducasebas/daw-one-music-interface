/**
 * 3.29.9 (owner, 17 December 2026: "soms lijkt er iets van hapering te zitten in de gui terwijl de muziek smooth
 * loopt"). The live state arrives as one large snapshot (about 30 KB) up to twice a second, and each one re-renders the
 * whole shell, even when only the playback clock moved. The seek bar, video and beat looks already run that clock
 * forward locally, so such an update changes nothing on screen. It is skipped while the clock it carries stays within
 * a quarter second of where the last applied snapshot said it would be; anything else (a seek, a pause, a track,
 * volume, telemetry, any other field) is applied at once, and the clock is refreshed at least every few seconds.
 */
export const clockTolerance=.25,quietLimitMs=4000;
/** The snapshot as text without its clock fields (playback position and time, sensor heartbeat). */
export function withoutClock(value){
 const playback=value?.playback,sensors=value?.sensors;
 try{return JSON.stringify(value,function(key,v){if(this===playback&&(key==='position'||key==='observedAt'))return undefined;if(this===sensors&&key==='lastHeartbeat')return undefined;return v;});}
 catch{return null;}
}
/** How far (in seconds) the playback clock in `after` is from where `before` said it would be. */
export function clockDrift(before,after){
 const a=before?.playback,b=after?.playback;
 if(!a||!b)return a===b?0:Infinity;
 if(!Number.isFinite(a.position)||!Number.isFinite(b.position))return a.position===b.position?0:Infinity;
 const elapsed=a.playing&&Number.isFinite(a.observedAt)&&Number.isFinite(b.observedAt)?(b.observedAt-a.observedAt)/1000:0;
 return Math.abs(b.position-(a.position+elapsed));
}
/** Returns a function that says whether a new snapshot must be applied (true) or only moves the clock (false). */
export function createSnapshotFilter({now=()=>performance.now(),tolerance=clockTolerance,quietMs=quietLimitMs}={}){
 let key=null,applied=null,at=-Infinity;
 return value=>{
  const next=withoutClock(value),time=now();
  if(next!==null&&next===key&&applied&&time-at<quietMs&&clockDrift(applied,value)<=tolerance)return false;
  key=next;applied=value;at=time;return true;
 };
}
