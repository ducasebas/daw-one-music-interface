import test from 'node:test';
import assert from 'node:assert/strict';
import {crossfadeState,crossfadeValues} from '../shared/crossfade.js';
test('older Music Assistant: switch plus whole seconds; 1.2 s becomes 1 s',()=>{
 const s=crossfadeState({values:{crossfade:{type:'boolean',value:false,default_value:false},crossfade_duration:{type:'integer',value:null,default_value:6,range:[1,10]}}});
 assert.deepEqual(s,{supported:true,kind:'switch',enabled:false,seconds:6,min:1,max:10,step:1});
 assert.deepEqual(crossfadeValues(s,{enabled:true,seconds:1.2}),{crossfade:true,crossfade_duration:1});
 assert.deepEqual(crossfadeValues(s,{enabled:false}),{crossfade:false});
});
test('newer Music Assistant: smart fades with decimal seconds keeps 1.2 s and clamps',()=>{
 const s=crossfadeState({values:[{key:'smart_fades_mode',type:'string',value:'disabled'},{key:'crossfade_duration',type:'float',value:8,range:[1,10]}]});
 assert.equal(s.kind,'smart-fades');assert.equal(s.enabled,false);assert.equal(s.step,0.1);
 assert.deepEqual(crossfadeValues(s,{enabled:true,seconds:1.2}),{smart_fades_mode:'standard_crossfade',crossfade_duration:1.2});
 assert.deepEqual(crossfadeValues(s,{enabled:true,seconds:40}),{smart_fades_mode:'standard_crossfade',crossfade_duration:10});
});
test('players without crossfade settings are not offered it',()=>{
 assert.deepEqual(crossfadeState({values:{volume_normalization:{value:true}}}),{supported:false});
 assert.throws(()=>crossfadeValues({supported:false},{enabled:true}));assert.throws(()=>crossfadeValues(crossfadeState({values:{crossfade:{value:true},crossfade_duration:{value:2}}}),{enabled:'yes'}));
});
// 3.28.7: current Music Assistant keeps crossfade in its global queue settings (config/core, domain player_queues).
const globalConfig=(enabled,mode)=>({domain:'player_queues',values:{crossfade_enabled:{type:'boolean',value:enabled,default_value:false},crossfade_mode:{type:'string',value:mode,default_value:'smart_crossfade',options:[{title:'Standard',value:'standard_crossfade'},{title:'Smart',value:'smart_crossfade'}]},crossfade_duration:{type:'integer',value:null,default_value:8,range:[1,15]}}});
test('current Music Assistant: global crossfade with standard and smart types, applying to all players',()=>{
 const s=crossfadeState(globalConfig(null,null));
 assert.deepEqual(s,{supported:true,kind:'global',scope:'all-players',enabled:false,seconds:8,min:1,max:15,step:1,mode:'smart_crossfade',modes:['standard_crossfade','smart_crossfade']});
 assert.deepEqual(crossfadeValues(s,{enabled:true,seconds:1.2}),{crossfade_enabled:true,crossfade_duration:1});
 assert.deepEqual(crossfadeValues(s,{enabled:true,seconds:30,mode:'standard_crossfade'}),{crossfade_enabled:true,crossfade_duration:15,crossfade_mode:'standard_crossfade'});
 assert.deepEqual(crossfadeValues(s,{enabled:false}),{crossfade_enabled:false});
 assert.throws(()=>crossfadeValues(s,{enabled:true,mode:'global'}));assert.throws(()=>crossfadeValues(s,{enabled:true,mode:'loud'}));
});
test('a smart type that Music Assistant marks unavailable is not offered; old variants reject a type',()=>{
 const c=globalConfig(true,'standard_crossfade');c.values.crossfade_mode.options[1].disabled=true;
 const s=crossfadeState(c);assert.equal(s.enabled,true);assert.deepEqual(s.modes,['standard_crossfade']);
 assert.throws(()=>crossfadeValues(s,{enabled:true,mode:'smart_crossfade'}));
 const old=crossfadeState({values:{crossfade:{value:false},crossfade_duration:{value:2}}});assert.throws(()=>crossfadeValues(old,{enabled:true,mode:'standard_crossfade'}));
});
