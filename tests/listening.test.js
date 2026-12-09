import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeRooms} from '../shared/multiroom.js';
import {listeningState,listeningReasons} from '../shared/listening.js';
const raw=(id,extra={})=>({player_id:id,name:id,available:true,provider:'squeezelite',playback_state:'idle',supported_features:['set_members'],can_group_with:['squeezelite'],...extra});
const state=(players,selectedId)=>({connected:true,localId:'pi',selectedId,rooms:normalizeRooms(players,'pi')});
test('3.28.11: selecting an AirPlay group without TuneBox says it is not playing along, and why',()=>{
 const s=state([raw('pi'),raw('muziek',{name:'Muziek',provider:'airplay',playback_state:'playing',can_group_with:['airplay']})],'muziek');
 assert.deepEqual(listeningState(s),{name:'Muziek',reason:'incompatible'});assert.ok(listeningReasons.incompatible.includes('AirPlay'));
});
test('3.28.11: no note when TuneBox is selected, is in the selected group, or leads it',()=>{
 assert.equal(listeningState(state([raw('pi'),raw('rivo')],'pi')),null);
 assert.equal(listeningState(state([raw('pi',{synced_to:'rivo'}),raw('rivo',{group_members:['rivo','pi']})],'rivo')),null);
 assert.equal(listeningState(state([raw('pi',{group_members:['pi','rivo']}),raw('rivo',{synced_to:'pi'})],'rivo')),null);
 assert.equal(listeningState({...state([raw('pi'),raw('rivo')],'rivo'),connected:false}),null);
});
test('3.28.11: a compatible room TuneBox has not joined asks to join in Rooms',()=>{
 assert.deepEqual(listeningState(state([raw('pi'),raw('rivo',{name:'Rivo'})],'rivo')),{name:'Rivo',reason:'not-joined'});
});
