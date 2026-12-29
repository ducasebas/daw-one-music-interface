import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer,request} from 'node:http';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {RemoteAccess,remoteAddress,remoteView,remoteEvent,remoteLimits,remoteRooms} from '../server/remote-control.js';

const temp=()=>mkdtempSync(join(tmpdir(),'tunebox-remote-'));
const req=(cookie='')=>({headers:{cookie}});

test('a remote QR code pairs exactly one phone and stores only a hash',()=>{
 const dir=temp();let now=1000;
 try{
  const access=new RemoteAccess(dir,{now:()=>now}),{token}=access.createPair();
  assert.equal(access.pairing(),true);
  const {credential}=access.complete(token,'Pixel <script>');
  assert.throws(()=>access.complete(token,'Second'),/expired or was already used/);
  const raw=readFileSync(join(dir,'remote.json'),'utf8');
  assert.equal(raw.includes(credential.split('.')[1]),false);
  assert.equal(statSync(join(dir,'remote.json')).mode&0o777,0o600);
  const phone=access.phone(req('a=b; tunebox_remote='+credential));
  assert.equal(phone.name,'Pixel script');
  const tampered=credential.slice(0,-1)+(credential.endsWith('0')?'1':'0');assert.equal(access.phone(req('tunebox_remote='+tampered)),null);
  assert.match(access.cookie(credential),/HttpOnly; SameSite=Strict/);
  // Survives a restart until forgotten.
  const restarted=new RemoteAccess(dir,{now:()=>now});
  assert.equal(restarted.phone(req('tunebox_remote='+credential)).id,phone.id);
  restarted.forget(phone.id);
  assert.equal(restarted.phone(req('tunebox_remote='+credential)),null);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('remote codes expire, a new code replaces the old one and the phone count is bounded',()=>{
 const dir=temp();let now=0;
 try{
  const access=new RemoteAccess(dir,{now:()=>now});
  const first=access.createPair();now+=remoteLimits.pairMs+1;
  assert.throws(()=>access.complete(first.token),/expired/);
  const a=access.createPair(),b=access.createPair();
  assert.throws(()=>access.complete(a.token),/expired/);
  access.complete(b.token,'One');
  for(let i=1;i<remoteLimits.phones;i++)access.complete(access.createPair().token,'P'+i);
  assert.throws(()=>access.createPair(),/Forget a phone/);
  assert.deepEqual(access.forgetAll(),[]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('3.30.1: Settings codes pair owner phones, Party and invitation codes pair guests, older phones stay owners',()=>{
 const dir=temp();
 try{
  const access=new RemoteAccess(dir);
  const owner=access.complete(access.createPair({role:'owner'}).token,'Mine');assert.equal(owner.role,'owner');
  const guest=access.complete(access.createPair().token,'Friend');assert.equal(guest.role,'guest');
  const pin=access.complete(access.createPair().token,'Knows PIN',{owner:true});assert.equal(pin.role,'owner');
  assert.equal(access.owner(req('tunebox_remote='+guest.credential)),false);assert.equal(access.owner(req('tunebox_remote='+owner.credential)),true);
  assert.equal(access.setRole(guest.id,'owner').find(p=>p.id===guest.id).role,'owner');assert.throws(()=>access.setRole(guest.id,'admin'));assert.throws(()=>access.setRole('0'.repeat(16),'guest'));
  assert.equal(new RemoteAccess(dir).list().find(p=>p.id===guest.id).role,'owner');
  const raw=JSON.parse(readFileSync(join(dir,'remote.json'),'utf8'));for(const p of raw.phones)delete p.role;writeFileSync(join(dir,'remote.json'),JSON.stringify(raw));
  assert.deepEqual(new RemoteAccess(dir).list().map(p=>p.role),['owner','owner','owner']);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('3.30.1: the remote view carries the Like state and whether the screen rests, never the Like accounts\' secrets',()=>{
 const base={mode:'music-assistant',sources:{active:'music-assistant'},musicLikes:{available:true,key:'b'.repeat(64),state:'partial',title:'Song',artist:'A',accounts:[{domain:'spotify',state:'saved'},{domain:'tidal',state:'no_match'}]},device:{displayAwake:false},playback:{index:0,queue:[{title:'Song'}]}};
 const view=remoteView(base);assert.deepEqual(view.like,{key:'b'.repeat(64),state:'partial',accounts:[{domain:'spotify',state:'saved'},{domain:'tidal',state:'no_match'}]});assert.equal(view.display.awake,false);
 assert.equal(remoteView({...base,musicLikes:{...base.musicLikes,available:false}}).like,null);
 assert.equal(remoteView({...base,bluetooth:{active:true,volume:5,limit:30}}).like,null);
 assert.equal(remoteView({...base,device:{displayAwake:true}}).display.awake,true);assert.equal(view.display.off,false);assert.equal(remoteView({...base,screenOff:true}).display.off,true);
});
test('corrupt remote storage pairs nothing',()=>{
 const dir=temp();
 try{writeFileSync(join(dir,'remote.json'),'{broken');const access=new RemoteAccess(dir);assert.equal(access.invalid,true);assert.deepEqual(access.list(),[]);}
 finally{rmSync(dir,{recursive:true,force:true});}
});

test('the remote LAN address never offers the setup hotspot or loopback',()=>{
 assert.equal(remoteAddress({lo:[{family:'IPv4',address:'127.0.0.1',internal:true}],wlan0:[{family:'IPv4',address:'10.42.0.1',internal:false},{family:'IPv4',address:'192.168.1.20',internal:false}]}),'192.168.1.20');
 assert.equal(remoteAddress({wlan0:[{family:'IPv4',address:'192.168.1.20'}],eth0:[{family:'IPv4',address:'192.168.1.21'}]}),'192.168.1.21');
 assert.equal(remoteAddress({wlan0:[{family:'IPv4',address:'169.254.3.3'}]}),null);
});

test('the remote view exposes playback only',()=>{
 const view=remoteView({mode:'music-assistant',musicAssistant:{status:'connected',volumeLimit:40},preferences:{maxVolume:35,prefs:{volumeLimitConfigured:true}},hostTelemetry:{secret:1},playback:{connected:true,playing:true,index:0,volume:20,muted:false,queue:[{title:'Song',artist:'A',album:'B',duration:100,artwork:'/api/artwork/abc'}]}});
 assert.equal(view.playback.title,'Song');assert.equal(view.volumeLimit,35);assert.equal(view.searchAvailable,true);
 assert.equal(JSON.stringify(view).includes('secret'),false);
 const bt=remoteView({bluetooth:{active:true,volume:12,limit:30},playback:{queue:[]}});
 assert.equal(bt.playback.volume,12);assert.equal(bt.volumeLimit,30);assert.equal(bt.searchAvailable,false);
});
test('the remote mirrors the TuneBox style and what plays next, without telemetry or settings',()=>{
 const view=remoteView({mode:'music-assistant',preferences:{themePreferences:{selected:'cinematic',mode:'manual'},clock:{timeZone:'Europe/Amsterdam'}},hostTelemetry:{power:{watts:12}},
  playback:{index:0,sourceFormat:{codec:'flac',sampleRate:96000,bitDepth:24},queue:[{title:'Now'},{title:'Next song',artist:'Next artist',artwork:'/api/artwork/x'}]}});
 assert.deepEqual(view.playback.next,{title:'Next song',artist:'Next artist'});assert.equal(view.playback.quality,'FLAC · 96 kHz · 24-bit');
 assert.equal(view.style.skin,'cinematic');assert.match(view.style.font,/Inter/);assert.match(view.style.accent,/^#[0-9a-f]{6}$/i);
 assert.deepEqual(Object.keys(view.style).sort(),['accent','background','font','muted','radius','skin','surface','text','weight']);
 const json=JSON.stringify(view);for(const word of ['watts','timeZone','themePreferences'])assert.equal(json.includes(word),false,word);
 const bt=remoteView({bluetooth:{active:true,volume:5,limit:30},playback:{index:0,queue:[{title:'Phone'},{title:'Hidden'}],sourceFormat:{codec:'aac'}}});
 assert.equal(bt.playback.next,null);assert.equal(bt.playback.quality,null);
});

test('remote notifications carry only id, title and a short detail',()=>{
 const view=remoteView({playback:{queue:[]}},{notifications:[{id:'update',title:'Update available',detail:'2026.11.20',section:'updates',icon:'update',secret:1},{id:'x'},{title:'no id'}]});
 assert.deepEqual(view.notifications,[{id:'update',title:'Update available',detail:'2026.11.20'}]);assert.deepEqual(remoteView({playback:{queue:[]}}).notifications,[]);
});
test('remote commands are allowlisted and volume rises in bounded steps',()=>{
 const view={playback:{volume:20},volumeLimit:40};
 assert.deepEqual(remoteEvent({type:'pause'},view),{type:'pause'});
 assert.deepEqual(remoteEvent({type:'volume',value:100},view),{type:'volume',value:30});
 assert.deepEqual(remoteEvent({type:'volume',value:5},view),{type:'volume',value:5});
 assert.deepEqual(remoteEvent({type:'mute',value:true},view),{type:'mute',value:true});
 for(const bad of [{type:'seek',position:3},{type:'queue-remove',id:'x'},{type:'pause',extra:1},{type:'volume',value:'loud'},{type:'mute',value:1},null,[]])assert.throws(()=>remoteEvent(bad,view));
 assert.throws(()=>remoteEvent({type:'volume',value:10},{playback:{volume:null},volumeLimit:40}),/not available/);
});

test('3.28.8: the phone scrubs only where TuneBox allows it and sees the queue, radio and keep playing',()=>{
 const queue=[{title:'Now',artist:'A',duration:200,mediaKey:'library://track/1',genres:['Indie folk',3]},{title:'Next',artist:'B',duration:100,artwork:'/api/artwork/x'},{title:'Later',artist:'C'}];
 const snap=(extra={})=>({mode:'music-assistant',musicAssistant:{status:'connected'},preferences:{prefs:{}},playback:{connected:true,index:0,capabilities:['seek','play'],queue},...extra});
 const view=remoteView(snap());
 assert.equal(view.playback.seekable,true);assert.equal(view.radioAvailable,true);assert.equal(view.keepPlaying,true);
 assert.deepEqual(view.playback.queue.map(i=>i.title),['Next','Later']);assert.equal(view.playback.upcoming,2);assert.deepEqual(view.playback.genre,['Indie folk']);
 assert.deepEqual(remoteEvent({type:'seek',position:512.6},view),{type:'seek',position:200});
 assert.deepEqual(remoteEvent({type:'seek',position:-4},view),{type:'seek',position:0});
 for(const bad of [{type:'seek'},{type:'seek',position:'end'},{type:'seek',position:3,extra:1}])assert.throws(()=>remoteEvent(bad,view));
 // Scrubbing off in Settings, no seek capability or Bluetooth: the phone shows the bar but cannot move it.
 for(const s of [snap({preferences:{prefs:{seekEnabled:false}}}),snap({playback:{connected:true,index:0,capabilities:['play'],queue}}),snap({bluetooth:{active:true}})]){
  const v=remoteView(s);assert.equal(v.playback.seekable,false);assert.throws(()=>remoteEvent({type:'seek',position:10},v),/cannot be scrubbed/);
 }
 assert.equal(remoteView(snap({bluetooth:{active:true}})).radioAvailable,false);
 assert.equal(remoteView(snap({musicAssistant:{status:'offline'}})).radioAvailable,false);
 assert.equal(remoteView(snap({preferences:{prefs:{keepPlaying:false}}})).keepPlaying,false);
 assert.equal(remoteView({mode:'simulation',playback:{queue}}).keepPlaying,null);
});

test('3.30.2: the phone sees queue ids, the TuneBox look and the rooms it may play along with',()=>{
 const queue=[{id:'q1',title:'Now',artist:'A',duration:200},{id:'q2',title:'Next',artist:'B'},{title:'No id'}];
 const snap=(extra={})=>({mode:'music-assistant',musicAssistant:{status:'connected'},preferences:{prefs:{visualizer:'meters',nowPlayingEffects:true}},playback:{connected:true,index:0,capabilities:['play'],queue},...extra});
 const room=(id,extra={})=>({id,name:id.toUpperCase(),available:true,state:'idle',parentId:null,members:[],canGroupWith:[],provider:'squeezelite',type:'player',...extra});
 const rooms=(local={},other={})=>({connected:true,controlEnabled:true,localId:'tb',localLimit:60,limit:40,revision:'a'.repeat(64),busy:false,rooms:[room('tb',{volume:20,...local}),room('kitchen',{state:'playing',title:'Song',artist:'Band',canGroup:true,canGroupWith:['tb'],...other})]});
 const view=remoteView(snap(),{rooms:rooms()});
 assert.deepEqual(view.playback.queue.map(i=>i.id),['q2',undefined]);assert.equal(view.queueEditable,true);
 assert.deepEqual(view.look,{visualizer:'meters',effects:true});
 assert.deepEqual(view.rooms.targets.map(r=>[r.id,r.stopOwn]),[['kitchen',false]]);assert.equal(view.rooms.volumeReady,true);assert.equal(view.rooms.joined,null);
 // TuneBox's own music is the only thing in the way: joining stops it first, as on TuneBox.
 assert.deepEqual(remoteRooms(rooms({state:'playing'})).targets.map(r=>[r.id,r.stopOwn]),[['kitchen',true]]);
 assert.equal(remoteRooms(rooms({volume:80})).volumeReady,false);
 assert.deepEqual(remoteRooms(rooms({parentId:'kitchen'},{members:['tb']})).joined,{id:'kitchen',name:'KITCHEN'});
 assert.equal(remoteRooms(rooms({},{state:'paused'})).targets.length,0);
 assert.equal(remoteRooms({...rooms(),controlEnabled:false}).targets.length,0);
 // Bluetooth, Spotify or no Music Assistant: no rooms and no queue editing.
 assert.equal(remoteView(snap({bluetooth:{active:true}}),{rooms:rooms()}).rooms,null);assert.equal(remoteView(snap({bluetooth:{active:true}})).queueEditable,false);
 assert.equal(remoteView({mode:'simulation',playback:{queue}},{rooms:rooms()}).rooms,null);
 assert.deepEqual(remoteView({mode:'simulation',playback:{queue},preferences:{prefs:{visualizer:'organ'}}}).look,{visualizer:'off',effects:false});
});

const freePort=async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const port=s.address().port;await new Promise(r=>s.close(r));return port;};
const call=(port,path,{method='GET',headers={},body}={})=>new Promise((resolve,reject)=>{const data=body===undefined?null:JSON.stringify(body);const q=request({host:'127.0.0.1',port,path,method,headers:{...(data?{'Content-Type':'application/json'}:{}),...headers}},r=>{let text='';r.on('data',c=>text+=c);r.on('end',()=>{let json=null;try{json=JSON.parse(text);}catch{}resolve({status:r.statusCode,headers:r.headers,json,text});});});q.once('error',reject);if(data)q.write(data);q.end();});

test('HTTP: the remote listener pairs from the wall QR code and only reaches playback',async()=>{
 const dir=temp(),port=await freePort(),remotePort=await freePort();
 const child=spawn(process.execPath,['server/index.js'],{env:{...process.env,NODE_ENV:'production',HOST:'127.0.0.1',PORT:String(port),DAW_STATE_DIR:dir,DAW_PLAYBACK_MODE:'simulation',DAW_REMOTE_HOST:'127.0.0.1',DAW_REMOTE_PORT:String(remotePort),DAW_REMOTE_ADDRESS:'127.0.0.1',DAW_REMOTE_IDLE_MS:'100'},stdio:'ignore'});
 try{
  let ready=false;for(let i=0;i<150;i++){try{if((await call(port,'/api/health')).status===200){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,40));}assert.equal(ready,true);
  // No phones paired: nothing listens on the LAN port.
  await assert.rejects(call(remotePort,'/api/remote/session'));
  const token=(await call(port,'/api/updates')).json.controlToken,wall={'X-TuneBox-Control':token};
  assert.equal((await call(port,'/api/remote/pairing',{method:'POST',body:{action:'start'}})).status,403);
  const shown=await call(port,'/api/remote/pairing',{method:'POST',headers:wall,body:{action:'start'}});
  assert.equal(shown.status,200);assert.match(shown.json.url,new RegExp(`^http://127\\.0\\.0\\.1:${remotePort}/remote\\.html#pair=[a-f0-9]{48}$`));
  const pair=shown.json.url.split('#pair=')[1];
  // Kiosk-only management is not reachable from the phone listener, and phone routes are not on the kiosk port.
  assert.equal((await call(remotePort,'/api/remote/pairing',{method:'POST',body:{action:'start'}})).status,403);
  assert.equal((await call(port,'/api/remote/state')).status,404);
  assert.equal((await call(remotePort,'/api/remote/state')).status,401);
  assert.equal((await call(remotePort,'/')).headers.location,'/remote.html');
  const wrong=await call(remotePort,'/api/remote/pair',{method:'POST',body:{token:'0'.repeat(48),name:'Evil'}});assert.equal(wrong.status,403);
  const paired=await call(remotePort,'/api/remote/pair',{method:'POST',body:{token:pair,name:'Phone'}});
  assert.equal(paired.status,200);const cookie=paired.headers['set-cookie'][0].split(';')[0];
  assert.equal((await call(remotePort,'/api/remote/pair',{method:'POST',body:{token:pair,name:'Again'}})).status,403);
  const phone={Cookie:cookie};
  assert.equal((await call(remotePort,'/api/remote/name',{method:'POST',body:{name:'Guest one'}})).status,401);
  const renamed=await call(remotePort,'/api/remote/name',{method:'POST',headers:phone,body:{name:'Guest one'}});assert.equal(renamed.status,200);assert.equal(renamed.json.name,'Guest one');
  assert.equal((await call(remotePort,'/api/remote/session',{headers:phone})).json.name,'Guest one');
  assert.equal((await call(remotePort,'/api/remote/name',{method:'POST',headers:phone,body:{name:'Other',id:'forged'}})).status,400);
  assert.equal((await call(port,'/api/remote/name',{method:'POST',headers:wall,body:{name:'Other'}})).status,404);

  // GUI 3.15: a paired phone can invite one more phone with a fresh single-use code; unpaired callers cannot.
  assert.equal((await call(remotePort,'/api/remote/invite',{method:'POST',body:{}})).status,401);
  const invite=await call(remotePort,'/api/remote/invite',{method:'POST',headers:phone,body:{}});assert.equal(invite.status,200);assert.match(invite.json.url,new RegExp(`^http://127\\.0\\.0\\.1:${remotePort}/remote\\.html#pair=[a-f0-9]{48}$`));assert.equal(invite.json.pinRequired,false);
  assert.equal((await call(port,'/api/remote/invite',{method:'POST',headers:wall,body:{}})).status,404);
  const second=await call(remotePort,'/api/remote/pair',{method:'POST',body:{token:invite.json.url.split('#pair=')[1],name:'Friend'}});assert.equal(second.status,200);
  const friend=(await call(port,'/api/remote/phones')).json.phones.find(p=>p.name==='Friend');assert.ok(friend);
  // 3.30.1: the phone paired from Settings is the owner's; an invited phone is a guest. Guests keep music control only.
  const guest={Cookie:second.headers['set-cookie'][0].split(';')[0]};
  assert.equal((await call(remotePort,'/api/remote/session',{headers:phone})).json.role,'owner');assert.equal((await call(remotePort,'/api/remote/session',{headers:guest})).json.role,'guest');
  assert.equal(friend.role,'guest');
  for(const [path,body] of [['/api/remote/like',{key:'a'.repeat(64)}],['/api/remote/display',{action:'rest'}],['/api/remote/keep-playing',{enabled:false}],['/api/remote/invite',{}],['/api/remote/rooms',{action:'leave',revision:'a'.repeat(64)}],['/api/remote/look',{effects:true}],['/api/remote/crossfade',{enabled:true}],['/api/remote/queue',{action:'remove',id:'x'}],['/api/remote/queue',{action:'up',id:'x'}],['/api/remote/queue',{action:'move',id:'x',shift:2}],['/api/remote/queue',{action:'shuffle'}]]){const refused=await call(remotePort,path,{method:'POST',headers:guest,body});assert.equal(refused.status,403,path);assert.equal(refused.json.code,'owner-only');}
  assert.equal((await call(remotePort,'/api/remote/event',{method:'POST',headers:guest,body:{type:'pause'}})).status,200);
  const rested=await call(remotePort,'/api/remote/display',{method:'POST',headers:phone,body:{action:'rest'}});assert.equal(rested.status,200);assert.equal(rested.json.display.awake,false);
  const woke=await call(remotePort,'/api/remote/display',{method:'POST',headers:phone,body:{action:'wake'}});assert.equal(woke.json.display.awake,true);
  // 3.30.3: screen off now; a wake (or a touch) ends it.
  const off=await call(remotePort,'/api/remote/display',{method:'POST',headers:phone,body:{action:'off'}});assert.equal(off.status,200);assert.equal(off.json.display.awake,false);assert.equal(off.json.display.off,true);
  const back=await call(remotePort,'/api/remote/display',{method:'POST',headers:phone,body:{action:'wake'}});assert.equal(back.json.display.awake,true);assert.equal(back.json.display.off,false);
  assert.equal((await call(remotePort,'/api/remote/display',{method:'POST',headers:phone,body:{action:'off',extra:1}})).status,409);
  // 3.30.2: an owner phone changes the TuneBox look; invalid looks are refused; the wall settings follow.
  const looked=await call(remotePort,'/api/remote/look',{method:'POST',headers:phone,body:{visualizer:'spectrum',effects:true}});assert.equal(looked.status,200);assert.deepEqual(looked.json.look,{visualizer:'spectrum',effects:true});
  assert.equal((await call(port,'/api/preferences')).json.prefs.visualizer,'spectrum');
  for(const body of [{visualizer:'organ'},{effects:'yes'},{volume:50},{}])assert.equal((await call(remotePort,'/api/remote/look',{method:'POST',headers:phone,body})).status,409);
  // Without Music Assistant: no rooms, queue editing or library on the phone, but clear answers rather than errors.
  assert.equal((await call(remotePort,'/api/remote/rooms',{method:'POST',headers:phone,body:{action:'join',targetId:'x',revision:'a'.repeat(64)}})).status,409);
  assert.equal((await call(remotePort,'/api/remote/queue',{method:'POST',headers:guest,body:{action:'play',id:'x'}})).status,409);
  assert.equal((await call(remotePort,'/api/remote/browse?type=albums',{headers:guest})).status,409);
  assert.equal((await call(remotePort,'/api/remote/browse?type=albums')).status,401);
  assert.equal((await call(remotePort,'/api/remote/crossfade',{headers:phone})).json.supported,false);
  // Only TuneBox itself changes a role.
  assert.equal((await call(remotePort,'/api/remote/role',{method:'POST',headers:phone,body:{id:friend.id,role:'owner'}})).status,403);
  assert.equal((await call(port,'/api/remote/role',{method:'POST',body:{id:friend.id,role:'owner'}})).status,403);
  const promoted=await call(port,'/api/remote/role',{method:'POST',headers:wall,body:{id:friend.id,role:'owner'}});assert.equal(promoted.status,200);assert.equal(promoted.json.phones.find(p=>p.id===friend.id).role,'owner');
  assert.equal((await call(remotePort,'/api/remote/session',{headers:guest})).json.role,'owner');
  assert.equal((await call(port,'/api/remote/role',{method:'POST',headers:wall,body:{id:friend.id,role:'admin'}})).status,409);assert.equal((await call(port,'/api/remote/forget',{method:'POST',headers:wall,body:{id:friend.id}})).status,200);
  // GUI 3.16: a paired phone may send a screen-rest photo; it waits until TuneBox itself accepts it, and metadata is stripped.
  const photo=Buffer.concat([Buffer.from([0xff,0xd8,0xff,0xe1,0x00,0x08]),Buffer.from('Exif\0\0'),Buffer.from([0xff,0xdb,0x00,0x04,1,2,0xff,0xda,0x00,0x02]),Buffer.alloc(400,7),Buffer.from([0xff,0xd9])]);
  const raw=(path,headers)=>new Promise((resolve,reject)=>{const q=request({host:'127.0.0.1',port:remotePort,path,method:'POST',headers:{'Content-Type':'image/jpeg','Content-Length':photo.length,...headers}},r=>{let text='';r.on('data',c=>text+=c);r.on('end',()=>resolve({status:r.statusCode,json:JSON.parse(text||'null')}));});q.on('error',reject);q.end(photo);});
  assert.equal((await raw('/api/remote/rest-photo',{})).status,401);
  const sent=await raw('/api/remote/rest-photo',phone);assert.equal(sent.status,200);assert.equal(sent.json.status.pending.from,'Guest one');assert.equal(sent.json.status.current,null);
  assert.equal((await call(remotePort,'/api/rest-photo',{method:'POST',headers:phone,body:{action:'accept'}})).status,403);
  assert.equal((await call(port,'/api/rest-photo',{method:'POST',body:{action:'accept'}})).status,403);
  const accepted=await call(port,'/api/rest-photo',{method:'POST',headers:wall,body:{action:'accept'}});assert.equal(accepted.status,200);assert.equal(accepted.json.current.revision,1);assert.equal(accepted.json.pending,null);
  const stored=readFileSync(join(dir,'rest-photo.jpg'));assert.equal(stored.includes(Buffer.from('Exif')),false);assert.equal(stored.length,photo.length-10);
  assert.equal((await call(port,'/api/rest-photo/current')).status,200);
  const state=await call(remotePort,'/api/remote/state',{headers:phone});assert.equal(state.status,200);assert.equal(state.json.playback.volume,32);
  for(const path of ['/api/state','/api/updates','/api/preferences','/api/system','/api/network','/api/security/status','/api/remote/phones'])assert.equal((await call(remotePort,path,{headers:phone})).status,403,path);
  for(const [path,body] of [['/api/event',{type:'pause'}],['/api/preferences',{revision:0,patch:{}}],['/api/device',{command:'wifi'}],['/api/reset',{}],['/api/remote/forget',{all:true}]])assert.equal((await call(remotePort,path,{method:'POST',headers:phone,body})).status,403,path);
  const play=await call(remotePort,'/api/remote/event',{method:'POST',headers:phone,body:{type:'play'}});assert.equal(play.status,200);assert.equal(play.json.playback.playing,true);
  const loud=await call(remotePort,'/api/remote/event',{method:'POST',headers:phone,body:{type:'volume',value:100}});assert.equal(loud.status,200);assert.equal(loud.json.playback.volume,42);
  assert.equal((await call(remotePort,'/api/remote/event',{method:'POST',headers:phone,body:{type:'seek',position:9}})).status,409);
  assert.equal((await call(remotePort,'/api/remote/event',{method:'POST',headers:{...phone,Origin:'http://attacker.example'},body:{type:'pause'}})).status,403);
  // 3.28.8: track radio from the phone takes the song on the server, needs Music Assistant and a strict body.
  for(const body of [{},{confirmReplace:'yes'},{confirmReplace:true,id:'library://track/9'}])assert.equal((await call(remotePort,'/api/remote/radio',{method:'POST',headers:phone,body})).status,409);
  assert.match((await call(remotePort,'/api/remote/radio',{method:'POST',headers:phone,body:{confirmReplace:false}})).json.error,/Music Assistant|track radio/i);
  assert.notEqual((await call(remotePort,'/api/remote/radio',{method:'POST',body:{confirmReplace:false}})).status,200);
  assert.equal((await call(remotePort,'/api/remote/search?q=x',{headers:phone})).json.error,'Search needs Music Assistant');
  const listed=await call(port,'/api/remote/phones');assert.equal(listed.json.phones.length,1);assert.equal(listed.json.phones[0].name,'Guest one');
  assert.equal(JSON.stringify(listed.json).includes(cookie.split('.')[1]),false);
  const forgot=await call(port,'/api/remote/forget',{method:'POST',headers:wall,body:{id:listed.json.phones[0].id}});assert.equal(forgot.status,200);assert.deepEqual(forgot.json.phones,[]);
  // Briefly, a revoked phone is told to scan again; then the LAN listener closes.
  assert.equal((await call(remotePort,'/api/remote/state',{headers:phone})).status,401);
  await new Promise(r=>setTimeout(r,300));
  await assert.rejects(call(remotePort,'/api/remote/state',{headers:phone}));
 }finally{const ended=once(child,'exit');child.kill('SIGTERM');await ended;rmSync(dir,{recursive:true,force:true});}
});

test('HTTP: with a PIN, pairing a phone needs the unlocked wall settings',async()=>{
 const dir=temp(),port=await freePort(),remotePort=await freePort();
 const child=spawn(process.execPath,['server/index.js'],{env:{...process.env,NODE_ENV:'production',HOST:'127.0.0.1',PORT:String(port),DAW_STATE_DIR:dir,DAW_PLAYBACK_MODE:'simulation',DAW_REMOTE_HOST:'127.0.0.1',DAW_REMOTE_PORT:String(remotePort),DAW_REMOTE_ADDRESS:'127.0.0.1'},stdio:'ignore'});
 try{
  let ready=false;for(let i=0;i<150;i++){try{if((await call(port,'/api/health')).status===200){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,40));}assert.equal(ready,true);
  const token=(await call(port,'/api/updates')).json.controlToken,wall={'X-TuneBox-Control':token};
  const set=await call(port,'/api/security/set-pin',{method:'POST',headers:wall,body:{pin:'572941',confirmation:'572941'}});assert.equal(set.status,200);
  assert.equal((await call(port,'/api/remote/pairing',{method:'POST',headers:wall,body:{action:'start'}})).status,423);
  assert.equal((await call(port,'/api/remote/phones')).status,423);
  const admin=set.headers['set-cookie'][0].split(';')[0];
  assert.equal((await call(port,'/api/remote/pairing',{method:'POST',headers:{...wall,Cookie:admin},body:{action:'start'}})).status,200);
  // GUI 3.12 PARTY: the wall can show the code without unlocking, but then the phone needs the PIN.
  assert.equal((await call(port,'/api/remote/party',{method:'POST',body:{action:'start'}})).status,403,'device token still required');
  const party=await call(port,'/api/remote/party',{method:'POST',headers:wall,body:{action:'start'}});
  assert.equal(party.status,200);assert.equal(typeof party.json.phones,'number','no phone names without unlocking');assert.equal(party.json.pinRequired,true);
  const code=party.json.url.split('#pair=')[1];
  const ask=await call(remotePort,'/api/remote/pair',{method:'POST',body:{token:code,name:'Guest'}});assert.equal(ask.status,403);assert.equal(ask.json.code,'pin-required');
  const typo=await call(remotePort,'/api/remote/pair',{method:'POST',body:{token:code,name:'Guest',pin:'000000'}});assert.equal(typo.status,403);assert.equal(typo.json.code,'pin-wrong');
  const ok=await call(remotePort,'/api/remote/pair',{method:'POST',body:{token:code,name:'Guest',pin:'572941'}});assert.equal(ok.status,200,'a typo does not use up the code');
  assert.equal((await call(remotePort,'/api/remote/pair',{method:'POST',body:{token:code,name:'Again',pin:'572941'}})).status,403,'single use');
 }finally{const ended=once(child,'exit');child.kill('SIGTERM');await ended;rmSync(dir,{recursive:true,force:true});}
});
