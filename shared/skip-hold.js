/**
 * Calm track changes while skipping (owner, 21 Nov 2026): keep showing the track that was playing, with a loading
 * state, until Music Assistant reports a different track. A brief report of the old track after the new one has
 * appeared (stale state) is ignored for a settle time. Pure, so it can be tested without a browser.
 *
 * 3.28.4 (owner, 7 Dec 2026: after a skip the screen often jumps back to the previous record for a moment): the settle
 * time is 6 s, the old track is recognised by id or by title and artist (a stale report can carry other album/artwork
 * fields), and the same guard starts on every track change, also when the skip came from the remote, a button or
 * Music Assistant itself.
 */
export const skipHoldMs=8000,settleMs=6000;
export const trackKey=t=>t?[t.id??'',t.title??'',t.artist??'',t.album??''].join('\u0001'):'';
const sameTrack=(a,b)=>!!a&&!!b&&((a.id&&b.id&&a.id===b.id)||(!!a.title&&a.title===b.title&&(a.artist??'')===(b.artist??'')));
/** Start a hold when the user taps next/previous. */
export function startSkipHold(track,now){return track?{phase:'holding',from:track,fromKey:trackKey(track),shown:track,startedAt:now}:null;}
/** Start settling after a track change that did not come from a tap here (remote, button, Music Assistant). */
export function changeHold(previous,live,now){
 if(!previous||!live||trackKey(previous)===trackKey(live)||sameTrack(previous,live))return null;
 return {phase:'settling',from:previous,fromKey:trackKey(previous),shown:live,shownKey:trackKey(live),settledAt:now};
}
/** Given the live track, return the next hold state, the track to display and whether to show loading. */
export function observeSkip(hold,live,now){
 if(!hold)return {hold:null,display:live,loading:false};
 const key=trackKey(live),old=live&&(key===hold.fromKey||sameTrack(live,hold.from));
 if(hold.phase==='holding'){
  if(live&&!old)return {hold:{...hold,phase:'settling',shown:live,shownKey:key,settledAt:now},display:live,loading:false};
  if(now-hold.startedAt>skipHoldMs)return {hold:null,display:live,loading:false};
  return {hold,display:hold.from,loading:true};
 }
 // Settling: a stale report of the old track does not bring it back; any other new track is accepted.
 if(now-hold.settledAt>settleMs)return {hold:null,display:live,loading:false};
 if(!live||old)return {hold,display:hold.shown,loading:false};
 return {hold:{...hold,shown:live,shownKey:key},display:live,loading:false};
}
