import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {radioMemory,radioStarted,radioArmMs} from '../shared/radio.js';
import {MusicLibrary,aboutFacts} from '../server/music-library.js';

const pb=(ids,extra={})=>({queueId:'pi',queue:ids.map(id=>({id})),...extra});
test('3.20 radio: started here stays on while the queue rolls on and goes off when it is replaced',()=>{
  let m=radioStarted(pb(['a','b']),1000);
  // The reply still showed the old queue; the radio's own replacement shortly after counts.
  let r=radioMemory(m,pb(['r1','r2','r3']),2000);assert.equal(r.on,true);m=r.memory;
  r=radioMemory(m,pb(['r2','r3','r4']),60000);assert.equal(r.on,true);m=r.memory;
  r=radioMemory(m,pb(['r4','r5']),120000);assert.equal(r.on,true);m=r.memory;
  // A transient empty snapshot keeps the memory.
  r=radioMemory(m,pb([]),121000);assert.equal(r.on,false);assert.deepEqual(r.memory,m);
  r=radioMemory(m,pb(['r5','r6']),122000);assert.equal(r.on,true);m=r.memory;
  // Someone plays an album.
  r=radioMemory(m,pb(['x1','x2']),130000);assert.equal(r.on,false);assert.equal(r.memory,null);
});
test('3.20 radio: a replacement after the arming window, another room, or Music Assistant\'s own flag',()=>{
  const m=radioStarted(pb(['r1','r2']),0);
  assert.equal(radioMemory(m,pb(['r1','r2']),1).on,true);
  assert.equal(radioMemory({...m,armedUntil:0},pb(['x']),radioArmMs+1).on,false);
  assert.equal(radioMemory(m,{...pb(['r1']),queueId:'kitchen'},1).on,false);
  const own=radioMemory(null,pb(['q1'],{radio:true}));assert.equal(own.on,true);assert.deepEqual(own.memory.ids,['q1']);
  // When Music Assistant later drops radio_source, the queue memory keeps it on.
  assert.equal(radioMemory(own.memory,pb(['q1','q2'],{radio:false})).on,true);
  assert.equal(radioMemory(null,pb(['q1'],{radio:false})).on,false);
});
test('3.20 about: album and artist facts are plain, short and optional',()=>{
  const v=aboutFacts({album:{name:'For Emma'},artists:[{name:'Bon Iver'}],metadata:{popularity:70.6}},
    {name:'For Emma, Forever Ago',year:2008,album_type:'album',metadata:{label:'Jagjaguwar',genres:['indie folk','folk'],description:'<p>Recorded in a <b>cabin</b> &amp; released in 2007. '+'More words. '.repeat(80)+'</p>'}},
    {name:'Bon Iver',metadata:{description:'An American band.'}});
  assert.equal(v.album.name,'For Emma, Forever Ago');assert.equal(v.album.year,2008);assert.equal(v.album.type,'album');assert.equal(v.album.label,'Jagjaguwar');
  assert.ok(v.album.text.startsWith('Recorded in a cabin & released in 2007.'));assert.ok(v.album.text.length<=421);assert.ok(!/[<>]/.test(v.album.text));
  assert.equal(v.artist.text,'An American band.');assert.deepEqual(v.genres,['indie folk','folk']);assert.equal(v.popularity,71);
  const bare=aboutFacts({album:{name:'X'},artists:[{name:'Y'}]},null,null);
  assert.deepEqual(bare,{album:{name:'X',year:null,type:null,label:null,text:''},artist:{name:'Y',text:''},genres:[],popularity:null});
});
test('3.20 about: reads only the current Music Assistant song and caches it',async()=>{
  const uri='spotify://track/1',key=createHash('sha256').update(uri).digest('hex'),calls=[];
  const transport={command:async(cmd,args)=>{calls.push([cmd,args]);
    if(cmd==='player_queues/get')return {current_item:{media_item:{uri,media_type:'track',album:{uri:'spotify://album/2',name:'A'},artists:[{uri:'spotify://artist/3',name:'B'}]}}};
    if(cmd==='music/item_by_uri')return args.uri.includes('album')?{name:'Album A',year:1999,metadata:{description:'About A.'}}:{name:'Artist B',metadata:{description:'About B.'}};}};
  const service={status:'connected',queueId:'pi',transport,playback:{index:0,queue:[{mediaKey:key}]}};
  const lib=new MusicLibrary(service);
  const v=await lib.about(key);assert.equal(v.album.text,'About A.');assert.equal(v.artist.text,'About B.');assert.equal(v.album.year,1999);
  await lib.about(key);assert.equal(calls.length,3);
  await assert.rejects(lib.about('b'.repeat(64)),/song changed/);
  assert.ok(calls.every(([c])=>['player_queues/get','music/item_by_uri'].includes(c)));
});
