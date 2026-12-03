import { test } from "node:test";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {
  MusicAssistantTransport,
  websocketUrl,
} from "../server/ma-transport.js";
import { LiveMusicService, normalizeMusic } from "../server/ma-service.js";
import { musicConfig } from "../server/ma-config.js";
const player = {
  player_id: "pi",
  name: "Living room",
  available: true,
  playback_state: "playing",
  elapsed_time: 10,
  elapsed_time_last_updated: 10,
  current_media: { title: "Live radio", artist: "Radio", duration: null },
  volume_level: 22,
  volume_muted: false,
  supported_features: ["volume_set", "volume_mute", "seek"],
  active_source: "pi",
};
const queue = {
  queue_id: "pi",
  active: true,
  state: "playing",
  elapsed_time: 12,
  elapsed_time_last_updated: 10,
  current_item: {
    queue_item_id: "q1",
    name: "Track",
    duration: 200,
    media_item: {
      name: "Song",
      artists: [{ name: "Artist" }],
      album: { name: "Album" },
    },
  },
  current_index: 0,
};
class FixtureSocket extends EventTarget {
  static calls = [];
  static partial = false;
  constructor() {
    super();
    this.readyState = 1;
    queueMicrotask(() =>
      this.dispatchEvent(
        new MessageEvent("message", {
          data: JSON.stringify({
            server_id: "fixture",
            server_version: "fixture-version",
            schema_version: 999,
          }),
        }),
      ),
    );
  }
  send(raw) {
    const frame = JSON.parse(raw);
    FixtureSocket.calls.push(frame);
    const results = {
      auth: { user: { name: "fixture" } },
      "players/all": [player],
      "players/get": player,
      "player_queues/all": [queue],
      "player_queues/items": [queue.current_item],
    };
    if (FixtureSocket.partial && frame.command === "players/all") {
      this.reply({
        message_id: frame.message_id,
        partial: true,
        result: [player],
      });
      this.reply({ message_id: frame.message_id, partial: false, result: [] });
    } else
      this.reply({
        message_id: frame.message_id,
        result: results[frame.command] ?? null,
      });
  }
  reply(frame) {
    queueMicrotask(() =>
      this.dispatchEvent(
        new MessageEvent("message", { data: JSON.stringify(frame) }),
      ),
    );
  }
  close() {
    this.readyState = 3;
    this.dispatchEvent(new Event("close"));
  }
}
const configuration = {
  url: "http://localhost:8095",
  token: "fixture-not-real",
  playerId: "pi",
  controlEnabled: true,
  volumeLimit: 40,
};
function transport() {
  return new MusicAssistantTransport({
    ...configuration,
    WebSocketImpl: FixtureSocket,
    timeoutMs: 100,
  });
}
function service(config = {}) {
  return new LiveMusicService(
    { ...configuration, ...config },
    { transport: transport(), retryMs: 5 },
  );
}
test("MA URL validates protocols and never embeds credentials", () => {
  for (const address of [
    "http://192.0.2.10:8095",
    "http://192.0.2.10:8095/",
    "ws://192.0.2.10:8095/ws",
    "http://192.0.2.10:8095/ws/",
  ]) {
    assert.equal(websocketUrl(address), "ws://192.0.2.10:8095/ws");
  }
  assert.equal(
    websocketUrl("https://example.test/ma/"),
    "wss://example.test/ma/ws",
  );
  assert.equal(
    websocketUrl("ws://localhost:8095/ws"),
    "ws://localhost:8095/ws",
  );
  for (const s of [
    "file:///x",
    "https://u:p@example.test",
    "https://example.test?token=x",
  ])
    assert.throws(() => websocketUrl(s));
});
test("real transport protocol: server-info, token auth, selected player/queue and volume/mute/seek commands", async () => {
  FixtureSocket.calls = [];
  const t = transport();
  await t.connect();
  assert.equal(FixtureSocket.calls[0].command, "auth");
  const snap = await t.snapshot("pi");
  assert.equal(snap.queue.queue_id, "pi");
  await t.control("pi", "volume", 30);
  await t.control("pi", "seek", 50);
  await t.control("pi", "mute", true);
  assert.deepEqual(
    FixtureSocket.calls.slice(-3).map((f) => [f.command, f.args]),
    [
      ["players/cmd/volume_set", { player_id: "pi", volume_level: 30 }],
      ["players/cmd/seek", { player_id: "pi", position: 50 }],
      ["players/cmd/volume_mute", { player_id: "pi", muted: true }],
    ],
  );
  t.close();
});
test("partial responses merge; disconnect rejects pending and clears callbacks", async () => {
  FixtureSocket.partial = true;
  const t = transport();
  await t.connect();
  assert.equal((await t.command("players/all")).length, 1);
  FixtureSocket.partial = false;
  const socket = t.socket;
  socket.send = () => {};
  const p = t.command("unanswered");
  socket.close();
  await assert.rejects(p, /disconnected/);
  assert.equal(t.pending.size, 0);
  t.close();
});
test("command errors and timeouts reject without leaking server details", async () => {
  const t = transport();
  await t.connect();
  t.socket.send = (raw) =>
    t.socket.reply({
      message_id: JSON.parse(raw).message_id,
      error_code: 401,
      details: "secret server error",
    });
  await assert.rejects(t.command("test"), (e) => !e.message.includes("secret"));
  t.socket.send = () => {};
  await assert.rejects(t.command("test"), /timed out/);
  t.close();
});
test("metadata, queue, timing, actual volume and unknown radio duration normalize", () => {
  const p = normalizeMusic(
    { player, queue, items: [queue.current_item] },
    12000,
  );
  assert.equal(p.queue[0].title, "Song");
  assert.equal(p.queue[0].artist, "Artist");
  assert.equal(p.volume, 22);
  assert.equal(p.observedAt, 10000);
  assert.equal(p.position, 12);
  assert.equal(normalizeMusic({ player }, 12000).queue[0].duration, null);
});
test('changing a live control ceiling never sends a volume command until the user moves the control',async()=>{
 FixtureSocket.calls=[];const t=transport(),service=new LiveMusicService({...configuration,playerId:'pi',controlEnabled:true},{transport:t});
 try{
  await service.start();const before=service.playback.volume,calls=FixtureSocket.calls.length;
  service.setVolumeLimit(65);
  assert.equal(service.publicStatus().volumeLimit,65);
  assert.equal(service.publicStatus().defaultVolumeLimit,40);
  assert.equal(service.playback.volume,before);
  assert.equal(FixtureSocket.calls.length,calls);
  await service.control({type:'volume',value:62});
  assert.ok(FixtureSocket.calls.some(c=>c.command==='players/cmd/volume_set'&&c.args.volume_level===62));
  assert.throws(()=>service.setVolumeLimit(101));
 }finally{service.stop();}
});
test("live volume ceiling, read-only mode and no automatic play or volume on connect", async () => {
  FixtureSocket.calls = [];
  const s = service();
  await s.start();
  assert.equal(s.status, "connected");
  assert.ok(
    !FixtureSocket.calls.some((f) => f.command.startsWith("players/cmd")),
  );
  await s.control({ type: "volume", value: 99 });
  assert.equal(
    FixtureSocket.calls.find((f) => f.command === "players/cmd/volume_set").args
      .volume_level,
    40,
  );
  assert.equal(
    JSON.stringify(s.publicStatus()).includes("fixture-not-real"),
    false,
  );
  await assert.rejects(s.control({ type: "simulation-verified" }));
  s.stop();
  const read = service({ controlEnabled: false });
  await read.start();
  await assert.rejects(read.control({ type: "play" }), /read-only/);
  read.stop();
});
test("player must be selected explicitly; events and reconnect resynchronize without replaying controls", async () => {
  const s = service({ playerId: "" });
  await s.start();
  assert.equal(s.playback.connected, false);
  await assert.rejects(s.control({ type: "play" }));
  await s.selectPlayer("pi");
  assert.equal(s.playback.queue[0].title, "Song");
  await assert.rejects(s.selectPlayer("unknown"));
  s.transport.emit({ event: "queue_updated", object_id: "pi" });
  assert.ok(s.timer);
  s.failed("fixture disconnect");
  assert.equal(s.playback.connected, false);
  assert.ok(s.retryTimer);
  await new Promise((resolve) => setTimeout(resolve, 25));
  assert.equal(s.status, "connected");
  assert.equal(s.playback.volume, null, "selection does not establish a local volume identity");
  s.stop();
});
test('manual connection tests share an ongoing handshake and never replay playback, grouping or volume',async()=>{
 FixtureSocket.calls=[];
 const t=transport(),connect=t.connect.bind(t);let release,count=0;
 const wait=new Promise(r=>release=r);t.connect=async()=>{count++;await wait;return connect();};
 const s=new LiveMusicService(configuration,{transport:t,retryMs:1000});
 try{
  const initial=s.start(),a=s.reconnect(),b=s.reconnect();assert.equal(count,1);release();await Promise.all([initial,a,b]);
  assert.equal(s.status,'connected');assert.equal(s.playerId,'pi');assert.equal(await s.reconnect(),true);
  s.failed('Connection lost');const attempts=[s.reconnect(),s.reconnect(),s.reconnect()];await Promise.all(attempts);
  assert.equal(count,2);assert.equal(s.playerId,'pi');assert.equal(s.status,'connected');
  assert.equal(FixtureSocket.calls.some(c=>c.command.startsWith('players/cmd/')||c.command.startsWith('player_queues/cmd/')),false);
 }finally{s.stop();}
});
test("invalid config fails closed and simulation needs no credentials", () => {
  assert.deepEqual(musicConfig({}), { mode: "simulation" });
  assert.throws(() => musicConfig({ DAW_PLAYBACK_MODE: "music-assistant" }));
  assert.throws(() =>
    musicConfig({
      DAW_PLAYBACK_MODE: "music-assistant",
      MA_URL: "http://localhost",
      MA_VOLUME_LIMIT: "200",
    }),
  );
  assert.equal(
    musicConfig({
      DAW_PLAYBACK_MODE: "music-assistant",
      MA_URL: "http://localhost",
    }).controlEnabled,
    false,
  );
});
test("inactive queues do not mask external-source metadata", () => {
  const p = normalizeMusic(
    { player, queue: { ...queue, active: false }, items: [queue.current_item] },
    12000,
  );
  assert.equal(p.queue[0].title, "Live radio");
  assert.equal(p.queue.length, 1);
  assert.equal(p.position, 10);
});
test("unknown-duration radio position advances without a fabricated duration", async () => {
  const { positionAt } = await import("../shared/playback.js");
  const p = normalizeMusic({ player }, 12000);
  assert.equal(positionAt(p, 15000), 15);
});

test("live MA startup distinguishes authentication codes without exposing server error details", async () => {
  for (const [code, expected] of [
    [20, "auth-required"],
    [21, "auth-failed"],
    [22, "permissions"],
  ]) {
    const t = transport();
    t.connect = async () => {
      throw Object.assign(Error("private authentication detail"), { code });
    };
    const s = new LiveMusicService(configuration, {
      transport: t,
      retryMs: 10000,
    });
    await s.start();
    assert.equal(s.publicStatus().errorCode, expected);
    assert.equal(s.publicStatus().connected, false);
    assert.equal(
      JSON.stringify(s.publicStatus()).includes(
        "private authentication detail",
      ),
      false,
    );
    s.stop();
  }
});

test("bounded streamed catalogue replies retain only the requested item budget", async () => {
  FixtureSocket.partial = true;
  const t = transport();
  await t.connect();
  try {
    const result = await t.command("players/all", {}, { maxItems: 1 });
    assert.equal(result.length, 1);
  } finally {
    t.close();
    FixtureSocket.partial = false;
  }
});

test('live queue selection and deletion use registered queue-item IDs and never the simulation adapter',async()=>{
 FixtureSocket.calls=[];const client=transport(),service=new LiveMusicService(configuration,{transport:client});
 try{await service.start();service.playback.queue.push({id:'q2',title:'Next song',duration:180});
  await service.control({type:'queue-select',id:'q2'});
  assert.deepEqual(FixtureSocket.calls.find(c=>c.command==='player_queues/play_index').args,{queue_id:'pi',index:'q2'});
  service.playback.queue.push({id:'q2',title:'Next song',duration:180});
  await service.control({type:'queue-remove',id:'q2'});
  assert.deepEqual(FixtureSocket.calls.find(c=>c.command==='player_queues/delete_item').args,{queue_id:'pi',item_id_or_index:'q2'});
  const sent=FixtureSocket.calls.filter(c=>['player_queues/play_index','player_queues/delete_item'].includes(c.command)).length;
  await assert.rejects(service.control({type:'queue-select',id:'unregistered'}),/expired/);
  await assert.rejects(service.control({type:'queue-remove',id:'q1'}),/current track/);
  assert.equal(FixtureSocket.calls.filter(c=>['player_queues/play_index','player_queues/delete_item'].includes(c.command)).length,sent);
 }finally{service.stop();}
});

test("a reachable server without this TuneBox's player reports player-missing, not a connection failure", async () => {
  const t = transport();
  t.connect = async () => {};
  t.command = async (name) => {
    if (name === "players/all") return [{ player_id: "kitchen", name: "Kitchen", available: true }];
    throw Error("unexpected " + name);
  };
  const s = new LiveMusicService(configuration, { transport: t, retryMs: 10000 });
  await s.start();
  assert.equal(s.publicStatus().errorCode, "player-missing");
  assert.match(s.publicStatus().error, /TuneBox player not found/);
  s.stop();
});
test('a player without native seek seeks through its active Music Assistant queue',async()=>{
 const {seekCapabilities}=await import('../server/ma-service.js');
 const squeezelite={...player,supported_features:['volume_set','volume_mute','pause']};
 const music=normalizeMusic({player:squeezelite,queue},12000);
 assert.ok(music.capabilities.includes('queue_seek'));assert.ok(!music.capabilities.includes('seek'));assert.equal(music.queueId,'pi');
 assert.ok(!normalizeMusic({player:squeezelite},12000).capabilities.includes('queue_seek'),'no queue, no fallback');
 assert.deepEqual(seekCapabilities(['seek'],queue,200),['seek'],'native seek is preferred');
 assert.deepEqual(seekCapabilities(['pause'],queue,null),['pause'],'live streams without a duration cannot seek');
 FixtureSocket.calls=[];const t=transport();await t.connect();
 await t.queueSeek('pi',61.6);assert.deepEqual([FixtureSocket.calls.at(-1).command,FixtureSocket.calls.at(-1).args],['player_queues/seek',{queue_id:'pi',position:62}]);
 await assert.rejects(t.queueSeek('',10));await assert.rejects(t.queueSeek('pi',-1));t.close();
 const sent=[];const fake={subscribe:()=>()=>{},close(){},queueSeek:async(id,p)=>sent.push(['queue',id,p]),control:async(id,a,v)=>sent.push(['player',id,a,v])};
 const s=new LiveMusicService({...configuration,playerId:'pi',controlEnabled:true},{transport:fake});s.refresh=async()=>{};s.status='connected';
 s.playback={...music};await s.control({type:'seek',position:50});
 s.playback={...normalizeMusic({player,queue},12000)};await s.control({type:'seek',position:40});
 assert.deepEqual(sent,[['queue','pi',50],['player','pi','seek',40]]);
});
test('a player without native mute gets a soft mute that restores exactly the previous level, never louder',async()=>{
 const squeezelite={...player,supported_features:['volume_set','pause'],volume_level:30};
 const sent=[];let level=30;
 const fake={subscribe:()=>()=>{},close(){},control:async(id,a,v)=>{sent.push([a,v]);if(a==='volume')level=v;}};
 const s=new LiveMusicService({...configuration,playerId:'pi',controlEnabled:true,volumeLimit:25},{transport:fake});s.status='connected';
 s.refresh=async()=>{s.playback={...normalizeMusic({player:{...squeezelite,volume_level:level},queue},Date.now()),connected:true};s.applySoftMute('pi');};
 await s.refresh();
 assert.ok(s.playback.capabilities.includes('volume_mute_soft'));assert.equal(s.playback.muted,false);
 await s.control({type:'mute',value:true});assert.deepEqual(sent.at(-1),['volume',0]);assert.equal(s.playback.muted,true);
 await s.control({type:'mute',value:false});assert.deepEqual(sent.at(-1),['volume',25],'restores the previous level, capped by the volume limit');assert.equal(s.playback.muted,false);
 // Raising the volume elsewhere while muted ends the mute; a later unmute never jumps.
 level=10;await s.refresh();await s.control({type:'mute',value:true});s.softMute.at=0;level=12;await s.refresh();
 assert.equal(s.playback.muted,false);const before=sent.length;await s.control({type:'mute',value:false});assert.equal(sent.length,before,'nothing to restore');
 // Native mute is still used where the player supports it.
 const native=new LiveMusicService({...configuration,playerId:'pi',controlEnabled:true},{transport:fake});native.status='connected';native.refresh=async()=>{};
 native.playback={...normalizeMusic({player,queue},Date.now()),connected:true};native.applySoftMute('pi');
 assert.ok(!native.playback.capabilities.includes('volume_mute_soft'));await native.control({type:'mute',value:true});assert.deepEqual(sent.at(-1),['mute',true]);
});
test('"keep the music playing" is applied to TuneBox\'s own queue only, once per change, and never loops',async()=>{
 const sent=[];let enabled=false,fail=false;
 const fake={subscribe:()=>()=>{},close(){},setKeepPlaying:async(id,v)=>{sent.push([id,v]);if(fail)throw Error('unsupported');enabled=v;}};
 const s=new LiveMusicService({...configuration,playerId:'pi',controlEnabled:true},{transport:fake});s.status='connected';s.queueId='pi';
 s.refresh=async()=>{s.playback={...normalizeMusic({player,queue:{...queue,dont_stop_the_music_enabled:enabled}},Date.now())};s.syncKeepPlaying();};
 await s.refresh();assert.equal(s.playback.keepPlaying,false);
 s.wantKeepPlaying(true);await new Promise(r=>setTimeout(r,5));
 assert.deepEqual(sent,[['pi',true]]);assert.equal(s.playback.keepPlaying,true);
 await s.refresh();await s.refresh();assert.equal(sent.length,1,'no repeated commands once it matches');
 // Another room's queue (e.g. synced to a group leader) is never changed.
 s.queueId='kitchen';s.wantKeepPlaying(false);assert.equal(sent.length,1);
 // Read-only Music Assistant: no changes.
 s.queueId='pi';s.config.controlEnabled=false;s.syncKeepPlaying();assert.equal(sent.length,1);s.config.controlEnabled=true;
 // A server that refuses (no source with similar tracks) is reported once, not retried in a loop.
 fail=true;s.syncKeepPlaying();await new Promise(r=>setTimeout(r,5));assert.equal(s.keepPlayingError,'unsupported');
 await s.refresh();await s.refresh();assert.equal(sent.filter(([,v])=>v===false).length,1);
 // Versions without the field report null and nothing is sent.
 assert.equal(normalizeMusic({player,queue},Date.now()).keepPlaying,null);
 FixtureSocket.calls=[];const t=transport();await t.connect();await t.setKeepPlaying('pi',true);
 assert.deepEqual([FixtureSocket.calls.at(-1).command,FixtureSocket.calls.at(-1).args],['player_queues/dont_stop_the_music',{queue_id:'pi',dont_stop_the_music_enabled:true}]);t.close();
});
test('switching keep-playing on asks Music Assistant which sources suggest similar tracks, without changing anything',async()=>{
 const calls=[];let providers=[{name:'Tidal',supported_features:['search','similar_tracks']},{name:'Spotify',supported_features:['similar_tracks']},{name:'YouTube Music',supported_features:['similar_tracks']},{name:'Local files',supported_features:['search']}];
 const fake={subscribe:()=>()=>{},close(){},command:async(c)=>{calls.push(c);if(c==='providers'){if(providers==='fail')throw Error('unknown command');return providers;}},setKeepPlaying:async()=>{calls.push('SET');}};
 const s=new LiveMusicService({...configuration,playerId:'pi',controlEnabled:true},{transport:fake});s.status='connected';s.queueId='pi';
 s.playback={...normalizeMusic({player,queue:{...queue,dont_stop_the_music_enabled:false}},Date.now())};
 assert.deepEqual(await s.checkKeepPlaying(),{ok:true,reason:'ready',providers:['Tidal','Spotify','YouTube Music'],active:false});
 assert.equal(calls.includes('SET'),false,'the check never changes the queue');
 providers=[{name:'Local files',supported_features:['search']}];assert.equal((await s.checkKeepPlaying()).reason,'no-similar-sources');
 providers='fail';assert.equal((await s.checkKeepPlaying()).reason,'sources-unknown');
 s.config.controlEnabled=false;assert.equal((await s.checkKeepPlaying()).reason,'read-only');s.config.controlEnabled=true;
 s.queueId='group-leader';assert.equal((await s.checkKeepPlaying()).reason,'not-own-queue');s.queueId='pi';
 s.playback.keepPlaying=null;assert.equal((await s.checkKeepPlaying()).reason,'unsupported-version');
 s.status='disconnected';assert.equal((await s.checkKeepPlaying()).reason,'disconnected');
});
test('3.19: in a group or with another room selected, volume and mute control only this TuneBox',async()=>{
 const players=[{...player,type:'player',synced_to:'grp',volume_level:18},{...player,player_id:'rivo',name:'Rivo',synced_to:'grp',volume_level:60,supported_features:['volume_set']},{...player,player_id:'grp',name:'Group',type:'group',group_members:['pi','rivo'],volume_level:39,supported_features:['volume_set']}];
 const sent=[];
 const fake={subscribe:()=>()=>{},close(){},command:async c=>c==='players/all'?players:null,snapshot:async id=>({player:players.find(p=>p.player_id===id),queue:{...queue,queue_id:id},items:[],queueIds:[id]}),control:async(id,a,v)=>{sent.push([id,a,v]);}};
 const s=new LiveMusicService({...configuration,controlEnabled:true},{transport:fake,initialPlayerId:'grp'});s.status='connected';
 await s.refresh();
 assert.equal(s.playback.volume,18,'the screen shows the local level, not the group level');
 assert.ok(s.playback.capabilities.includes('volume_mute'),'mute works although Rivo cannot mute');
 await s.control({type:'mute',value:true});await s.control({type:'volume',value:25});
 assert.deepEqual(sent,[['pi','mute',true],['pi','volume',25]]);
 s.playerId='rivo';await s.refresh();await s.control({type:'volume',value:30});
 assert.deepEqual(sent.at(-1),['pi','volume',30],'another selected room still leaves its volume to Rooms');
 s.config.playerId='missing';await s.refresh();await s.control({type:'volume',value:31});
 assert.deepEqual(sent.at(-1),['pi','volume',31],'changing the default room never changes the pinned local volume identity');
 s.localVolumeId='missing';await s.refresh();await assert.rejects(s.control({type:'volume',value:32}),/no volume control/);
 assert.deepEqual(sent.at(-1),['pi','volume',31]);
});
test('a configured group cannot become the local volume identity',async()=>{
 const s=new LiveMusicService({...configuration,playerId:'group'},{transport:{subscribe:()=>()=>{},close(){}}});
 s.players=[{player_id:'group',type:'group'}];assert.throws(()=>s.volumeTarget(),/local amplifier/);s.stop();
});
test('a configured external player is never a substitute for an unverified local identity',()=>{
 const s=new LiveMusicService({...configuration,playerId:'external'},{localVolumeId:null,transport:{subscribe:()=>()=>{},close(){}}});
 s.players=[{player_id:'external',type:'player',available:true}];assert.equal(s.localVolumeRoom(),null);assert.throws(()=>s.volumeTarget(),/local amplifier/);s.stop();
});
