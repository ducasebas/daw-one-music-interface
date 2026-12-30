import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeMusic} from '../server/ma-service.js';
import {remoteView} from '../server/remote-control.js';

// 3.30.6 (owner, 29 December 2026: "De queu besturen op die streepjes werkt niet goed"): a waiting song that Music
// Assistant already sends to the speaker cannot move (the server refuses it), so TuneBox and the phone show no grip for it.
const player={player_id:'tb',available:true,playback_state:'playing'};
const item=i=>({queue_item_id:'q'+i,media_item:{uri:'u'+i,name:'Song '+i}});
test('3.30.6: the buffered waiting songs are reported as locked',()=>{
 const items=[item(4),item(5),item(6)];
 assert.equal(normalizeMusic({player,queue:{queue_id:'tb',current_index:4,index_in_buffer:5,current_item:items[0],items:9},items}).locked,1);
 assert.equal(normalizeMusic({player,queue:{queue_id:'tb',current_index:4,index_in_buffer:4,current_item:items[0],items:9},items}).locked,0);
 assert.equal(normalizeMusic({player,queue:{queue_id:'tb',current_index:4,current_item:items[0],items:9},items}).locked,0);
 assert.equal(normalizeMusic({player,queue:{queue_id:'tb',active:false,current_index:4,index_in_buffer:6,current_item:items[0],items:9},items}).locked,0);
});
test('3.30.6: the phone gets the same locked count, never for Bluetooth',()=>{
 const queue=[{id:'q1',title:'Now'},{id:'q2',title:'Two'},{id:'q3',title:'Three'}];
 const base={mode:'music-assistant',sources:{active:'music-assistant'},musicAssistant:{status:'connected',volumeLimit:40},device:{displayAwake:true},preferences:{prefs:{}}};
 const v=remoteView({...base,playback:{connected:true,playing:true,volume:20,index:0,position:0,upcoming:2,queue,track:queue[0],capabilities:[],locked:1}});
 assert.equal(v.playback.locked,1);
 assert.equal(remoteView({...base,playback:{connected:true,playing:true,volume:20,index:0,position:0,upcoming:2,queue,track:queue[0],capabilities:[]}}).playback.locked,0);
});
