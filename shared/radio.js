/** 3.20: whether song radio counts as "on" for the footer icon.
 * Music Assistant does not always keep `radio_source` after it filled the queue, so a radio started on this
 * TuneBox stays on until the queue is replaced. The queue snapshot is only a window of upcoming items, so the
 * memory rolls along: as long as the new window shares an item with the remembered ones, the radio continues
 * and the remembered set becomes the new window. No shared item means the queue was replaced, except for the
 * radio's own replacement shortly after it was started here. */
const queueIds=playback=>(Array.isArray(playback?.queue)?playback.queue:[]).map(t=>t?.id).filter(id=>typeof id==='string'&&id!=='none'&&id!=='current').slice(0,60);
export const radioArmMs=20000;
export function radioMemory(memory,playback,now=Date.now()){
  const queueId=playback?.queueId||null,ids=queueIds(playback);
  if(playback?.radio===true)return {on:true,memory:queueId&&ids.length?{...(memory?.queueId===queueId?memory:{}),queueId,ids,armedUntil:0}:memory};
  if(!memory)return {on:false,memory:null};
  if(!queueId||!ids.length)return {on:false,memory};
  if(memory.queueId!==queueId)return {on:false,memory:null};
  // Once the queue has changed while sharing items (the radio filled it after the current song), the arming
  // window closes: a later replacement is someone else's.
  if(ids.some(id=>memory.ids.includes(id))){const same=ids.length===memory.ids.length&&ids.every((id,i)=>id===memory.ids[i]);return {on:true,memory:{...memory,ids,armedUntil:same?memory.armedUntil||0:0}};}
  if(now<(memory.armedUntil||0))return {on:true,memory:{...memory,ids,armedUntil:0}};
  return {on:false,memory:null};
}
/** The memory right after this TuneBox started radio. The snapshot may still show the old queue, so the
 * next replacement within a short time is taken as the radio's own. */
export function radioStarted(playback,now=Date.now()){
  const queueId=playback?.queueId||null;
  return queueId?{queueId,ids:queueIds(playback),armedUntil:now+radioArmMs}:null;
}
