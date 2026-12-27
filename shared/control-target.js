const commands=new Set(['play','pause','next','previous','seek','volume','mute','queue-select','queue-remove','queue-add','queue-move','queue-shuffle']);
import {sourceSession} from './listening-sources.js';
export const controlTarget=rooms=>rooms?.selectedId&&rooms?.revision?{playerId:rooms.selectedId,revision:rooms.revision}:null;
export const controlScope=snapshot=>snapshot.spotify?.active?'spotify:'+snapshot.spotify.sessionId:snapshot.bluetooth?.active?'bluetooth:'+snapshot.bluetooth.sessionId:snapshot.controlTarget?JSON.stringify(snapshot.controlTarget):snapshot.mode||'simulation';
export const volumeScope=snapshot=>snapshot.outputVolume?.supported?'amplifier:'+snapshot.outputVolume.sessionId+':'+(sourceSession(snapshot)||'music'):controlScope(snapshot);
export function bindPlaybackEvent(event,snapshot){
  if(['volume','mute'].includes(event.type)&&snapshot.outputVolume?.supported)return {...event,outputId:event.outputId??snapshot.outputVolume.sessionId,sourceId:Object.hasOwn(event,'sourceId')?event.sourceId:sourceSession(snapshot)};
  if(snapshot.spotify?.active&&commands.has(event.type))return {...event,sourceId:snapshot.spotify.sessionId};
  return commands.has(event.type)&&!snapshot.bluetooth?.active&&snapshot.mode==='music-assistant'&&snapshot.controlTarget&&!event.target?{...event,target:{...snapshot.controlTarget}}:event;
}
/** An acknowledgement may update the view only while its local source/room still owns the controls. */
export function playbackResponseMatches(event,current){
  if(event.outputId&&current.outputVolume?.sessionId!==event.outputId)return false;
  if(Object.hasOwn(event,'sourceId')&&event.sourceId!==sourceSession(current))return false;
  return !(event.target&&current.controlTarget&&JSON.stringify(current.controlTarget)!==JSON.stringify(event.target));
}
export function requireControlTarget(target,rooms){
  if(!target||typeof target!=='object'||Array.isArray(target)||Object.keys(target).length!==2||typeof target.playerId!=='string'||typeof target.revision!=='string'||! /^[a-f0-9]{64}$/.test(target.revision)||target.playerId!==rooms.selectedId||target.revision!==rooms.revision)throw Error('The room or group changed. Adjust the current room again.');
  return target;
}
