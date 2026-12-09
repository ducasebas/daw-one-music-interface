import {roomLeader,roomOutputs,groupCandidate} from './multiroom.js';

/**
 * 3.28.11 (owner, 9 December 2026: selecting the "Muziek" group moved the controls but gave no sound): selecting a
 * room only controls it. When the selected room's group does not include this TuneBox, say so, with the reason
 * Music Assistant would refuse a join. Read-only; never groups or plays anything.
 */
export function listeningState(rooms){
 if(!rooms?.connected||!rooms.selectedId||!rooms.localId)return null;
 const list=rooms.rooms||[],local=list.find(p=>p.id===rooms.localId),selected=list.find(p=>p.id===rooms.selectedId);
 if(!local||!selected||selected.id===local.id)return null;
 const leader=roomLeader(list,selected.id)||selected;
 if(leader.id===local.id||roomOutputs(list,leader.id).some(p=>p.id===local.id))return null;
 return {name:selected.name,reason:groupCandidate(leader,local)||'not-joined'};
}

export const listeningReasons={
 incompatible:'Music Assistant cannot group TuneBox with these speakers, for example AirPlay. Add TuneBox to a mixed group in Music Assistant.',
 unsupported:'This room cannot take extra players. Add TuneBox to the group in Music Assistant.',
 'group-leader':'TuneBox leads its own group. Leave that group in Rooms first.',
 'other-group':'TuneBox is playing in another group.',
 offline:'TuneBox’s player is not available in Music Assistant right now.',
 'same-room':'Join this room in Rooms to play along.',
 'not-joined':'Join this room in Rooms to play along.',
};
