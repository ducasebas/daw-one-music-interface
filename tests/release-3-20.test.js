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
// 3.20.1: Wikipedia stories
import {wikipediaStory} from '../server/music-library.js';
function wiki(pages){
  const calls=[];
  const fetch=async url=>{calls.push(url);const u=new URL(url),lang=u.hostname.split('.')[0];
    if(u.pathname.endsWith('/search/page')){const q=u.searchParams.get('q');return {ok:true,json:async()=>({pages:(pages[lang]||{})[q]||[]})};}
    const key=decodeURIComponent(u.pathname.split('/').pop());const page=(pages[lang]||{}).summary?.[key];
    return page?{ok:true,json:async()=>page}:{ok:false,status:404,json:async()=>({})};};
  return {fetch,calls};
}
test('3.20.1 wikipedia: an album page must match title, say album and name the artist; Dutch first, English second',async()=>{
  const {fetch,calls}=wiki({
    nl:{'For Emma, Forever Ago Bon Iver album':[{key:'For_Emma_(film)',title:'For Emma',description:'film uit 2010',excerpt:''}]},
    en:{'For Emma, Forever Ago Bon Iver album':[
      {key:'For_Emma,_Forever_Ago',title:'For Emma, Forever Ago',description:'2007 studio album by Bon Iver',excerpt:'debut <span class="searchmatch">album</span>'}],
      summary:{'For_Emma,_Forever_Ago':{type:'standard',extract:'For Emma, Forever Ago is the debut studio album by American indie folk band Bon Iver. It was recorded in a remote cabin.',content_urls:{desktop:{page:'https://en.wikipedia.org/wiki/For_Emma,_Forever_Ago'}}}}},
  });
  const v=await wikipediaStory({kind:'album',name:'For Emma, Forever Ago',artist:'Bon Iver',lang:'nl',fetch});
  assert.equal(v.lang,'en');assert.match(v.text,/remote cabin/);assert.equal(v.source,'Wikipedia');assert.equal(v.url,'https://en.wikipedia.org/wiki/For_Emma,_Forever_Ago');
  assert.ok(calls.every(u=>/^https:\/\/(nl|en)\.wikipedia\.org\//.test(u)));
  // Only the album and artist names leave the box.
  assert.ok(calls.every(u=>!/mediaKey|spotify|token/i.test(u)));
});
test('3.20.1 wikipedia: Spotify suffixes are ignored, other artists\' albums and non-music pages are not used',async()=>{
  const {fetch}=wiki({nl:{'Rumours Fleetwood Mac album':[{key:'Rumours_(album)',title:'Rumours (album)',description:'',excerpt:'<span class="searchmatch">Rumours</span> is het elfde studioalbum van de Brits-Amerikaanse band Fleetwood Mac'}],
    summary:{'Rumours_(album)':{type:'standard',extract:'Rumours is het elfde studioalbum van Fleetwood Mac, uitgebracht in 1977.',content_urls:{desktop:{page:'https://nl.wikipedia.org/wiki/Rumours_(album)'}}}}}});
  const v=await wikipediaStory({kind:'album',name:'Rumours - Super Deluxe',artist:'Fleetwood Mac',lang:'nl',fetch});
  assert.equal(v.lang,'nl');assert.match(v.text,/1977/);
  const other=wiki({en:{'Rumours Someone Else album':[{key:'Rumours_(album)',title:'Rumours (album)',description:'1977 studio album by Fleetwood Mac',excerpt:''}]}});
  assert.equal(await wikipediaStory({kind:'album',name:'Rumours',artist:'Someone Else',fetch:other.fetch}),null);
  const queen=wiki({en:{'Queen':[{key:'Queen_regnant',title:'Queen regnant',description:'Female monarch',excerpt:''},{key:'Queen_(band)',title:'Queen (band)',description:'British rock band',excerpt:''}],
    summary:{'Queen_(band)':{type:'standard',extract:'Queen are a British rock band formed in London in 1970.',content_urls:{desktop:{page:'https://en.wikipedia.org/wiki/Queen_(band)'}}}}}});
  assert.match((await wikipediaStory({kind:'artist',name:'Queen',fetch:queen.fetch})).text,/British rock band/);
  const disamb=wiki({en:{'Adele':[{key:'Adele',title:'Adele',description:'English singer-songwriter (born 1988)',excerpt:''}],summary:{Adele:{type:'disambiguation',extract:'Adele may refer to'}}}});
  assert.equal(await wikipediaStory({kind:'artist',name:'Adele',fetch:disamb.fetch}),null);
  assert.equal(await wikipediaStory({kind:'artist',name:'Adele',fetch:async()=>{throw Error('offline');}}),null);
});
test('3.20.1 about: Wikipedia fills only a missing album story, never the artist, and nothing when switched off',async()=>{
  const uri='spotify://track/9',key=createHash('sha256').update(uri).digest('hex');
  const transport={command:async(cmd,args)=>cmd==='player_queues/get'?{current_item:{media_item:{uri,album:{uri:'spotify://album/2',name:'Rumours'},artists:[{uri:'spotify://artist/3',name:'Fleetwood Mac'}]}}}
    :args.uri.includes('album')?{name:'Rumours',year:1977,metadata:{}}:{name:'Fleetwood Mac',metadata:{description:'From Music Assistant.'}}};
  const service={status:'connected',queueId:'pi',transport,playback:{index:0,queue:[{mediaKey:key}]}};
  const urls=[];const fetch=async url=>{urls.push(url);const u=new URL(url);
    if(u.pathname.endsWith('/search/page'))return {ok:true,json:async()=>({pages:[{key:'Rumours_(album)',title:'Rumours (album)',description:'1977 studio album by Fleetwood Mac'}]})};
    return {ok:true,json:async()=>({type:'standard',extract:'Rumours is the eleventh studio album by Fleetwood Mac.',content_urls:{desktop:{page:'https://en.wikipedia.org/wiki/Rumours_(album)'}}})};};
  const lib=new MusicLibrary(service,{fetch});
  const on=await lib.about(key,{lang:'en'});
  assert.match(on.album.text,/eleventh/);assert.equal(on.album.source,'Wikipedia');assert.equal(on.artist.text,'From Music Assistant.');assert.equal(on.artist.source,undefined);
  assert.ok(urls.every(u=>u.includes('summary')||u.includes('album')),'no artist lookup');
  // Without a Music Assistant biography the artist stays empty: no Wikipedia artist text.
  const bare={...service,transport:{command:async(cmd,args)=>cmd==='player_queues/get'?await transport.command(cmd,args):args.uri.includes('album')?{name:'Rumours',metadata:{}}:{name:'Fleetwood Mac',metadata:{}}}};
  const v=await new MusicLibrary(bare,{fetch}).about(key,{lang:'en'});assert.equal(v.artist.text,'');assert.match(v.album.text,/eleventh/);
  const n=urls.length;const off=await lib.about(key,{lang:'en',online:false});
  assert.equal(off.album.text,'');assert.equal(urls.length,n);
});
test('3.21 radio: with the current song kept, the arming window closes once the radio filled the queue',()=>{
  let m=radioStarted(pb(['a','b']),0);
  let r=radioMemory(m,pb(['a','b']),100);assert.equal(r.on,true);assert.ok(r.memory.armedUntil>0,'unchanged queue keeps the window');m=r.memory;
  r=radioMemory(m,pb(['a','r1','r2']),1000);assert.equal(r.on,true);assert.equal(r.memory.armedUntil,0);m=r.memory;
  r=radioMemory(m,pb(['x1','x2']),2000);assert.equal(r.on,false,'an album started right after is not the radio');
  const seeded=radioMemory({...radioStarted(pb(['a']),0),seed:'Skinny Love'},pb(['a','r1']),10);assert.equal(seeded.memory.seed,'Skinny Love');
});
// 3.22: the owner chooses a PIN of 4 to 6 digits.
import {DeviceSecurity} from '../server/security.js';
import {mkdtempSync as mkd,rmSync as rmd} from 'node:fs';
import {tmpdir as tmp} from 'node:os';
import {join as pj} from 'node:path';
test('3.22 PIN: 4, 5 or 6 digits are accepted and verified; 3 or 7 digits and letters are not',t=>{
  const dir=mkd(pj(tmp(),'tunebox-pin-'));t.after(()=>rmd(dir,{recursive:true,force:true}));
  const response={cookie:()=>{},setHeader:()=>{}},request={headers:{}};
  for(const pin of ['4826','48261','482619']){const s=new DeviceSecurity(pj(dir,pin));s.setPin(pin,pin,request,response);assert.doesNotThrow(()=>s.verify(pin));assert.throws(()=>s.verify(pin==='4826'?'4827':'4826'));}
  for(const pin of ['482','4826193','48a6']){const s=new DeviceSecurity(pj(dir,'x'+pin));assert.throws(()=>s.setPin(pin,pin,request,response),/4 to 6 digits/);}
  assert.throws(()=>new DeviceSecurity(pj(dir,'m')).setPin('4826','4827',request,response),/4 to 6 digits twice/);
});
// 3.23: after a cold boot the screen stays awake at least 15 minutes; the rest timer counts from then.
import {DeviceRuntime} from '../shared/runtime.js';
test('3.23 cold boot: no screen rest during the hold, the timer starts after it, input still counts',()=>{
  const t0=1_000_000,r=new DeviceRuntime(t0);r.displayTimeoutMs=120000;r.restHoldUntil=t0+15*60*1000;
  r.dispatch({type:'tick'},t0+200000);assert.equal(r.device.displayAwake,true,'normal timeout passed, but the hold applies');
  r.dispatch({type:'tick'},t0+15*60*1000+60000);assert.equal(r.device.displayAwake,true,'the timer counts from the end of the hold');
  r.dispatch({type:'tick'},t0+15*60*1000+120001);assert.equal(r.device.displayAwake,false);
  const n=new DeviceRuntime(t0);n.displayTimeoutMs=120000;n.dispatch({type:'tick'},t0+120001);assert.equal(n.device.displayAwake,false,'without a hold nothing changes');
});
