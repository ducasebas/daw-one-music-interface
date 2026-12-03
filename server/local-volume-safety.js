import {normalizeRooms} from '../shared/multiroom.js';

/** A TuneBox ceiling is never a ceiling for an external digital source/room. */
export function assertLocalVolumeSafe(service,outputs=null){
 const id=service.localVolumeId??service.config?.playerId??service.playerId;
 if(outputs&&!outputs.some(p=>p.id===id))return;
 const output=service.localOutput?.(),local=normalizeRooms(service.players,id).find(p=>p.id===id&&p.type!=='group');
 const level=output?.supported?(output.muted?0:output.value):local?.volume??(id===service.playerId?service.playback?.volume:null);
 if(!Number.isFinite(level)||level>service.config.volumeLimit)throw Error('Lower this TuneBox to its saved volume limit before starting music.');
}
