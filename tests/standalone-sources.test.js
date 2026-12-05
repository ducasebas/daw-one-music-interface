import test from 'node:test';
import assert from 'node:assert/strict';
import {SourceSwitch} from '../server/source-switch.js';
import {SpotifyClient} from '../server/spotify-client.js';
import {SourcePhoneSetup} from '../server/source-phone-setup.js';
import {sourceNavigation,sourceCan} from '../shared/listening-sources.js';
import {bindPlaybackEvent,volumeScope,playbackResponseMatches} from '../shared/control-target.js';
import {validateRequest,DeviceManager} from '../shared/device-manager.js';
import {canUpdate} from '../deploy/ota/policy.mjs';
import {spotifyPlayback,spotifyTrack} from '../shared/spotify.js';
import {SpotifyArtwork} from '../server/spotify-artwork.js';
import {controlVolumeLimit} from '../shared/volume.js';
import {remoteView,remoteEvent} from '../server/remote-control.js';
import {spotifyController} from '../deploy/manager/spotify.mjs';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const session='11111111-2222-4333-8444-555555555555';
test('standalone controls expose real source capabilities and never MA library or room buttons',()=>{
 const s={mode:'standalone',spotify:{active:true,connected:true,sessionId:session},outputVolume:{supported:true},playback:{connected:true,capabilities:['pause','seek']}};
 assert.deepEqual(sourceNavigation(s),['playing','queue']);assert.equal(sourceCan(s,'pause'),true);assert.equal(sourceCan(s,'next'),false);assert.equal(sourceCan(s,'volume'),true);
 assert.deepEqual(sourceNavigation({...s,spotify:{active:false}}),['playing']);assert.deepEqual(sourceNavigation({mode:'music-assistant'}),['playing','discover','library','search','queue','rooms']);
});
test('official Soloist cover metadata becomes a bounded opaque artwork ID with no MA credentials',async()=>{
 let requests=0;const cache=new SpotifyArtwork(async(url,options)=>{requests++;assert.equal(new URL(url).hostname,'i.scdn.co');assert.equal(Object.hasOwn(options.headers,'Authorization'),false);assert.equal(options.redirect,'error');return new Response('png',{headers:{'Content-Type':'image/png'}});});
 const track=spotifyTrack({decorations:{visual_identity:{cover:[{url:'https://i.scdn.co/image/example',size:'large'}]},creators:[{entity:{decorations:{identity:{name:'Example artist'}}}}]}});assert.equal(track.artist,'Example artist');const path=cache.register(track.artwork);assert.match(path,/^\/api\/artwork\/[a-f0-9]{64}$/);const id=path.split('/').at(-1);await cache.get(id);await cache.get(id);assert.equal(requests,1);
 for(const url of ['http://i.scdn.co/image/x','https://i.scdn.co.evil.test/x','https://127.0.0.1/x','https://user:pass@i.scdn.co/image/x'])assert.equal(cache.register(url),null);
 assert.doesNotThrow(()=>spotifyPlayback({item:null,upcoming:{},available_actions:{}}));assert.doesNotThrow(()=>spotifyTrack({decorations:{creators:{}}}));
});
test('every Spotify command is bound to the selected source while amplifier volume stays separate',()=>{
 const s={mode:'standalone',spotify:{active:true,sessionId:session},outputVolume:{supported:true,sessionId:'amp'}};
 assert.deepEqual(bindPlaybackEvent({type:'next'},s),{type:'next',sourceId:session});assert.deepEqual(bindPlaybackEvent({type:'volume',value:12},s),{type:'volume',value:12,outputId:'amp',sourceId:session});
 assert.notEqual(volumeScope(s),volumeScope({...s,spotify:{...s.spotify,sessionId:'new'}}));
});
test('Spotify volume acknowledgements reach the view but old source and amplifier responses cannot replace it',()=>{
 const s={mode:'standalone',spotify:{active:true,sessionId:session},outputVolume:{supported:true,sessionId:'amp'}},event=bindPlaybackEvent({type:'volume',value:33},s);
 assert.equal(playbackResponseMatches(event,s),true);
 assert.equal(playbackResponseMatches(event,{...s,spotify:{active:false}}),false);
 assert.equal(playbackResponseMatches(event,{...s,outputVolume:{supported:true,sessionId:'new-amp'}}),false);
 assert.equal(playbackResponseMatches(bindPlaybackEvent({type:'next'},s),{...s,spotify:{active:true,sessionId:'new-source'}}),false);
 const bt={bluetooth:{active:true,sessionId:'bt'},outputVolume:s.outputVolume};assert.equal(playbackResponseMatches(bindPlaybackEvent({type:'mute',value:true},bt),bt),true);
 const ma={mode:'music-assistant',controlTarget:{playerId:'local',revision:'a'}};assert.equal(playbackResponseMatches(bindPlaybackEvent({type:'next'},ma),{...ma,controlTarget:{playerId:'other',revision:'b'}}),false);
});
test('standalone volume uses the same saved ceiling as the local amplifier, including the safe first start',()=>{
 const s={mode:'standalone',outputVolume:{supported:true},preferences:{maxVolume:100,prefs:{volumeLimitConfigured:false}}};assert.equal(controlVolumeLimit(s),40);s.preferences.prefs.volumeLimitConfigured=true;assert.equal(controlVolumeLimit(s),100);
});
test('switch refuses a group without touching either player; failed starts retain an actionable failure',async()=>{
 const commands=[],make=context=>new SourceSwitch({context:()=>context,manage:async v=>{commands.push(v.command);if(v.command==='spotify-start')throw Error('expired build');},pauseLocal:async()=>commands.push('local-pause')});
 await assert.rejects(make({musicConfigured:true,independent:false}).select('spotify'),/Other rooms keep playing/);assert.deepEqual(commands,[]);
 const sw=make({musicConfigured:true,independent:true,localPlaying:true});await assert.rejects(sw.select('spotify'),/expired/);assert.equal(sw.pending,null);assert.deepEqual(commands,['local-pause','spotify-start']);
});
test('source changes serialize, stop only the previous input and reject double taps',async()=>{
 let finish;const gate=new Promise(r=>finish=r),commands=[];
 const sw=new SourceSwitch({context:()=>({bluetoothActive:true}),manage:async r=>{commands.push(r.command);if(r.command==='bluetooth-stop')await gate;},pauseLocal:()=>assert.fail()});
 const first=sw.select('spotify');await assert.rejects(sw.select('music-assistant'),/Wait/);finish();await first;assert.deepEqual(commands,['bluetooth-stop','spotify-start']);
});
test('an unreachable external MA server cannot block the independent Spotify source',async()=>{
 const calls=[],sw=new SourceSwitch({context:()=>({musicConfigured:true,independent:false,localPlaying:true}),probeMusic:async()=>false,manage:async v=>calls.push(v.command),pauseLocal:()=>assert.fail('Must not issue commands to an unreachable server')});
 await sw.select('spotify');assert.deepEqual(calls,['spotify-start']);assert.equal(sw.pending,null);
});
test('a quiesced Spotify input can be selected again after cancelled update preparation',async()=>{
 const calls=[],sw=new SourceSwitch({context:()=>({spotifyActive:false,spotifyPreferred:true,musicConfigured:true,independent:false}),manage:async v=>calls.push(v.command),pauseLocal:()=>assert.fail()});
 await sw.select('spotify');assert.deepEqual(calls,['spotify-stop','spotify-start']);calls.length=0;await sw.select('music-assistant');assert.deepEqual(calls,['spotify-stop']);
});
test('selected Spotify, including paused and disconnected sessions, blocks scheduled OTA',()=>{
 const s={mode:'standalone',device:{mode:'ready',faults:[],amplifierEnabled:false},playback:{playing:false},activity:{spotifyActive:true,localPlayback:false}};
 assert.equal(canUpdate(s),false);s.activity.spotifyActive=false;assert.equal(canUpdate(s),true);s.sources={software:{busy:true}};assert.equal(canUpdate(s),false);
});
test('source-software installation never blocks the manager independent local volume lane',async()=>{
 let finish;const waiting=new Promise(r=>finish=r),manager=new DeviceManager({perform:async c=>c==='spotify-import'?waiting:{command:c},status:async()=>({})});
 const job=manager.request({command:'spotify-import',args:{sha256:'a'.repeat(64),confirmed:true}});
 assert.deepEqual(await manager.request({command:'output-volume',args:{value:0}}),{command:'output-volume'});assert.deepEqual(await manager.request({command:'spotify-status'}),{command:'spotify-status'});finish({queued:true});await job;
 for(const args of [{confirmed:false},{confirmed:true,sha256:'https://example.com/archive'},{confirmed:true,sha256:'a'.repeat(64),path:'/tmp/payload'}])assert.throws(()=>validateRequest({command:'spotify-import',args}));
});
test('phone setup capabilities rotate, expire monotonically and never grant playback access',()=>{
 let now=0;const access=new SourcePhoneSetup({now:()=>now});const first=access.issue('http://127.0.0.1:3005').url.split('#')[1];assert.equal(access.accepts(first),true);assert.equal(access.accepts(first+'x'),false);
 const next=access.issue('http://127.0.0.1:3005').url.split('#')[1];assert.equal(access.accepts(first),false);assert.equal(access.accepts(next),true);now=900001;assert.equal(access.accepts(next),false);
});
class Socket extends EventTarget{static instances=[];constructor(url){super();this.url=url;this.sent=[];Socket.instances.push(this);}send(text){this.sent.push(JSON.parse(text));}close(){}open(){this.dispatchEvent(new Event('open'));}message(value){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(value)}));}}
test('Soloist protocol follows advertised restrictions, acknowledgements and disconnects without replay',async()=>{
 let source={active:true,sessionId:session,port:12345};const client=new SpotifyClient({read:()=>source,Socket});client.refresh();const ws=Socket.instances.at(-1);assert.equal(ws.url,'ws://127.0.0.1:12345');ws.open();ws.message({type:'auth_state',logged_in:true});assert.deepEqual(ws.sent.map(c=>c.command),['get_state','get_queue']);
 ws.message({type:'playback_state',status:'playing',available_actions:{pause:{},skip_next:{},seek:{}},item:{uri:'spotify:track:x',decorations:{identity:{name:'Example'},playback:{duration_ms:120000}}}});
 await assert.rejects(client.control({type:'previous',sourceId:session}),/not available/);await assert.rejects(client.control({type:'next',sourceId:'old'}),/changed/);
 const pending=client.control({type:'pause',sourceId:session});assert.equal(ws.sent.at(-1).command,'pause');ws.message({type:'command_result',command:'pause'});await pending;
 const next=client.control({type:'next',sourceId:session});ws.dispatchEvent(new Event('close'));await assert.rejects(next,/lost/);assert.equal(client.status().connected,false);source={active:false};client.refresh();assert.equal(client.status().active,false);client.close();
});
test('invalid Soloist frames cannot become logged-in state or leak third-party error text',async()=>{
 const client=new SpotifyClient({read:()=>({active:true,sessionId:session,port:12345}),Socket});client.refresh();const ws=Socket.instances.at(-1);ws.open();ws.message({type:'auth_state',logged_in:true});ws.message({type:'playback_state',available_actions:{play:{}}});const pending=client.control({type:'play',sourceId:session});ws.message({type:'error',message:'API-SECRET-DO-NOT-EXPOSE'});await assert.rejects(pending,e=>!e.message.includes('SECRET'));ws.dispatchEvent(new MessageEvent('message',{data:'invalid'}));assert.equal(client.status().connected,false);client.close();
});
test('moving Spotify to another device stops the local clock and never controls that remote device',async()=>{
 const client=new SpotifyClient({read:()=>({active:true,sessionId:session,port:12345}),Socket});client.refresh();const ws=Socket.instances.at(-1);ws.open();ws.message({type:'auth_state',logged_in:true,is_active:true});ws.message({type:'playback_state',status:'playing',is_active:true,available_actions:{pause:{}}});assert.equal(client.status().playback.playing,true);ws.message({type:'device_changed',is_active:false});assert.equal(client.status().playback.playing,false);assert.equal(client.status().connected,false);await assert.rejects(client.control({type:'pause',sourceId:session}));client.close();
});
test('Spotify queue and phone remote retain source identity and do not expose credentials',()=>{
 const p=spotifyPlayback({status:'playing',position:{position_ms:1000,timestamp_ms:100},item:{uri:'spotify:track:x',decorations:{identity:{name:'Example'}}},upcoming:[{item:{uri:'spotify:track:y',decorations:{identity:{name:'Next'}}}}],available_actions:{skip_next:{}}},true);
 const view=remoteView({mode:'standalone',spotify:{active:true,sessionId:session,apiKey:'private'},playback:p});assert.equal(view.searchAvailable,false);assert.equal(view.sourceId,session);assert.equal(view.playback.title,'Example');assert.deepEqual(remoteEvent({type:'next',sourceId:session},view),{type:'next',sourceId:session});assert.equal(JSON.stringify(view).includes('private'),false);
});
function controllerFixture(t,{failAudio=false,boot=false}={}){
 const root=mkdtempSync(join(tmpdir(),'tunebox-spotify-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 for(const name of ['state','run','data','config'])mkdirSync(join(root,name));
 const config=join(root,'config/spotify.json');writeFileSync(config,JSON.stringify({name:'TuneBox',apiKey:'private-fixture-key'}));const calls=[],volume={value:32,get:async()=>({supported:true}),set:async({value})=>{volume.value=value;calls.push(['volume',value]);}};
 const run=async(program,args)=>{calls.push([program,...args]);if(args[0]==='is-active')return args[1]==='tunebox-player.service'&&!boot?'active':'inactive';if(args[0]==='is-enabled')return args[1]==='tunebox-player.service'?'enabled':'disabled';if(args[0]==='start'&&args[1]==='daw-one-spotify-audio.service'&&failAudio)throw Error('audio busy');if(args[0]==='start'&&args[1]==='daw-one-spotify.service')writeFileSync(join(root,'data/ws.port'),'12345\n');return '';};
 const controller=spotifyController({run,volume,hardwareIdle:()=>true,base:join(root,'state'),runtime:join(root,'run'),data:join(root,'data'),config,exists:p=>p.startsWith('/etc/systemd')||p.startsWith('/usr/local/lib')||existsSync(p)});
 return {controller,root,config,calls,volume};
}
test('Spotify owns the fixed local output at zero, persists selection, and restores only the local services',async t=>{
 const f=controllerFixture(t);await f.controller.start();assert.equal(f.volume.value,0);assert.equal(f.controller.active(),true);assert.equal(existsSync(f.config+'.selected'),true);assert.equal(JSON.stringify(await f.controller.status()).includes('private-fixture-key'),false);
 await f.controller.stop();assert.equal(f.controller.active(),false);assert.equal(existsSync(f.config+'.selected'),false);assert.ok(f.calls.some(c=>c[1]==='start'&&c[2]==='tunebox-player.service'));assert.equal(f.calls.some(c=>c.includes('squeezelite.service')&&c[1]==='start'),false);
});
test('failed Spotify audio startup restores local ownership without raising amplifier volume',async t=>{
 const f=controllerFixture(t,{failAudio:true});await assert.rejects(f.controller.start(),/could not start/);assert.equal(f.volume.value,0);assert.equal(f.controller.active(),false);assert.equal(existsSync(f.config+'.selected'),false);assert.ok(f.calls.some(c=>c[1]==='start'&&c[2]==='tunebox-player.service'));
});
test('cold-boot failure never waits for a player that is ordered after source recovery',async t=>{
 const f=controllerFixture(t,{failAudio:true,boot:true});await assert.rejects(f.controller.start({boot:true}));assert.equal(f.volume.value,0);assert.equal(f.calls.some(c=>c[1]==='start'&&c[2]==='tunebox-player.service'),false);
});
test('shutdown preparation can preserve Spotify selection without restarting a player',async t=>{
 const f=controllerFixture(t);await f.controller.start();f.calls.length=0;await f.controller.stop({restartPlayers:false,preserveSelection:true});assert.equal(f.controller.active(),false);assert.equal(existsSync(f.config+'.selected'),true);assert.equal(f.calls.some(c=>c[1]==='start'),false);
});
test('returning to MA after cancelled preparation restores the saved local player at zero',async t=>{
 const f=controllerFixture(t);await f.controller.start();await f.controller.stop({restartPlayers:false,preserveSelection:true});f.calls.length=0;await f.controller.stop();
 assert.equal(f.volume.value,0);assert.equal(existsSync(f.config+'.selected'),false);assert.ok(f.calls.some(c=>c[1]==='start'&&c[2]==='tunebox-player.service'));
});
test('erasing setup removes the Spotify key and login data but retains the installed software',async t=>{
 const f=controllerFixture(t);writeFileSync(join(f.root,'data/login'),'private-login');await f.controller.clearSetup();assert.equal(existsSync(f.config),false);assert.equal(existsSync(join(f.root,'data/login')),false);assert.equal((await f.controller.status()).configured,false);
});
