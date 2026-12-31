import {balancedOrder,frontMoves,validShift,shuffleRead,shuffleWindow} from '../shared/queue-order.js';
import {trackGenres} from '../shared/automatic-dsp.js';
import { mediaImage } from "../shared/media.js";
import { EventEmitter } from "node:events";
import {createHash} from 'node:crypto';
import {youtubeTrackVideoId} from '../shared/youtube.js';
import {spotifyTrackUrl} from '../shared/share.js';
import { MusicAssistantTransport } from "./playback-transport.js";
import {normalizeRooms,roomLeader,roomOutputs} from '../shared/multiroom.js';
import {assertLocalVolumeSafe} from './local-volume-safety.js';
const emptyTrack = {
  id: "none",
  title: "Nothing playing",
  artist: "Music Assistant",
  album: "",
  duration: null,
};
/** The stable key of a queue item (the same one the queue, Like and the shuffle memory use). */
export const queueItemKey=item=>createHash('sha256').update(item?.media_item?.uri || item?.uri || JSON.stringify([item?.media_item?.name||item?.title||item?.name,item?.media_item?.artists||item?.artist,item?.media_item?.album?.name||item?.album,item?.duration])).digest('hex');
export function seekCapabilities(features, queue, duration) {
  const list = Array.isArray(features) ? features.filter((f) => typeof f === "string") : [];
  if (!list.includes("seek") && queue && typeof queue.queue_id === "string" && duration) list.push("queue_seek");
  return list;
}
export function normalizeMusic(
  { player, queue, items = [] },
  now = Date.now(),
) {
  const activeQueue = queue && queue.active !== false;
  const retainedQueue=queue&&!activeQueue&&queue.queue_id===player.player_id&&(player.playback_state||player.state)!=='playing';
  const visibleQueue=activeQueue||retainedQueue;
  const media = visibleQueue
    ? queue.current_item || items[0] || player.current_media
    : player.current_media;
  const convert = (item) => ({
    id: String(item?.queue_item_id || item?.uri || "current"),
    mediaKey: queueItemKey(item),
    title:
      item?.media_item?.name || item?.title || item?.name || "Unknown title",
    artist:
      item?.media_item?.artists?.map((a) => a.name).join(", ") ||
      item?.artist ||
      "",
    album: item?.media_item?.album?.name || item?.album || "",
    artwork:
      mediaImage(item?.media_item || item) || mediaImage(item)
        ? `/api/artwork/${mediaImage(item?.media_item || item) || mediaImage(item)}`
        : null,
    duration:
      Number.isFinite(item?.duration) && item.duration > 0
        ? item.duration
        : null,
    youtubeVideoId: youtubeTrackVideoId(item),
    spotifyUrl: spotifyTrackUrl(item),
    genres: trackGenres(item?.media_item?.metadata?.genres||item?.media_item?.genres||item?.metadata?.genres||item?.genres),
  });
  const track = media ? convert(media) : emptyTrack;
  const format=media?.streamdetails?.audio_format;
  const sourceFormat=format?{codec:typeof format.content_type==='string'?format.content_type.slice(0,40):null,sampleRate:Number.isFinite(format.sample_rate)?format.sample_rate:null,bitDepth:Number.isFinite(format.bit_depth)?format.bit_depth:null}:null;
  let list = visibleQueue ? items.map(convert) : [];
  if (!list.length || list[0].id !== track.id)
    list = [track, ...list.filter((t) => t.id !== track.id)];
  const stamp = activeQueue
    ? queue.elapsed_time_last_updated
    : player.elapsed_time_last_updated;
  const position = visibleQueue ? retainedQueue?(queue.resume_pos||queue.elapsed_time):queue.elapsed_time : player.elapsed_time;
  const volume = Number.isFinite(player.volume_level)
    ? Math.max(0, Math.min(100, player.volume_level))
    : null;
  return {
    connected: player.available !== false,
    playing:
      (player.playback_state || player.state || queue?.state) === "playing",
    position: Number.isFinite(position) ? Math.max(0, position) : 0,
    observedAt: Number.isFinite(stamp) ? Math.min(now, stamp * 1000) : now,
    index: 0,
    queue: list,
    queueSize:Number.isInteger(queue?.items)&&queue.items>=0?queue.items:list.filter(item=>item.id!=='none').length,
    volume,
    muted: player.volume_muted === true,
    playerName: player.name || player.player_id,
    playerId: player.player_id,
    // A player without native seek (e.g. Squeezelite) can still seek through its active
    // Music Assistant queue, which restarts the stream at the chosen position.
    capabilities: seekCapabilities(player.supported_features, activeQueue ? queue : null, track.duration),
    queueId: visibleQueue && typeof queue.queue_id === "string" ? queue.queue_id : null,
    // null: this Music Assistant version does not report "Don't stop the music".
    keepPlaying: typeof queue?.dont_stop_the_music_enabled === "boolean" ? queue.dont_stop_the_music_enabled : null,
    // 3.19: radio mode is on while Music Assistant keeps a radio source for this queue (null: not reported).
    radio: activeQueue && Array.isArray(queue.radio_source) ? queue.radio_source.length > 0 : null,
    // 3.22: how many songs follow the current one in the whole queue (the list above is only a window).
    upcoming: activeQueue && Number.isInteger(queue.items) && queue.items >= 0 ? Math.max(0, queue.items - (Number.isInteger(queue.current_index) ? queue.current_index + 1 : 1)) : null,
    // 3.30.6: waiting songs Music Assistant already sends to the speaker; they keep their place, so no grip is shown.
    locked: activeQueue && Number.isInteger(queue.index_in_buffer) && Number.isInteger(queue.current_index) ? Math.max(0, Math.min(3, queue.index_in_buffer - queue.current_index)) : 0,
    // 3.21: the song or artist the track radio started from, for the "Track radio" label.
    radioSeed: activeQueue && Array.isArray(queue.radio_source) && typeof queue.radio_source[0]?.name === "string" ? queue.radio_source[0].name.slice(0, 120) : null,
    source: "music-assistant",
    sourceFormat,
  };
}
export class LiveMusicService extends EventEmitter {
  constructor(
    config,
    { transport = new MusicAssistantTransport(config), retryMs = 1000, initialPlayerId = config.playerId, startupFallbackId = null, localVolumeId = config.playerId, localOutput=()=>null } = {},
  ) {
    super();
    this.config = {...config};
    this.localVolumeId=localVolumeId;
    this.localOutput=localOutput;
    this.defaultVolumeLimit = config.volumeLimit;
    this.transport = transport;
    this.retryMs = retryMs;
    this.retryCount = 0;
    this.stopped = true;
    this.refreshing = false;
    this.refreshPromise = null;
    this.dirty = false;
    this.timer = null;
    this.retryTimer = null;
    this.startPromise = null;
    this.pollTimer = null;
    this.queueIds = [];
    this.recentKeys = [];this.queueIndex=null;this.queueBuffer=null;
    // Mute for players without native mute: the volume to restore, kept in memory only.
    this.softMute = null;
    // "Keep the music playing": what the owner wants, and the last request per queue (no loops).
    this.keepPlayingWanted = null;
    this.keepPlayingSent = null;
    this.keepPlayingError = null;
    this.queueActive = false;
    this.players = [];
    this.playerId = initialPlayerId || config.playerId;
    this.startupFallbackId = startupFallbackId;
    this.status = "disconnected";
    this.error = null;
    this.errorCode = null;
    this.playback = {
      connected: false,
      playing: false,
      position: 0,
      observedAt: Date.now(),
      index: 0,
      queue: [emptyTrack],
      volume: null,
      muted: false,
      capabilities: [],
      source: "music-assistant",
    };
    this.unsubscribe = transport.subscribe((e) => {
      if (e.event === "disconnected") this.failed("Connection lost");
      else if (
        e.event?.startsWith("player") || e.event?.startsWith("queue")
      )
        this.scheduleRefresh();
    });
  }
  publicStatus() {
    return {
      mode: "music-assistant",
      connected: this.status === "connected",
      status: this.status,
      error: this.error,
      errorCode: this.errorCode,
      serverVersion: this.transport.info?.server_version || null,
      schemaVersion: this.transport.info?.schema_version ?? null,
      playerId: this.playerId,
      keepPlaying: {wanted: this.keepPlayingWanted, active: this.playback.keepPlaying ?? null, error: this.keepPlayingError},
      // The saved server address (validated, without credentials) so setup can show it again
      // when the connection drops. The access token never leaves the server.
      serverUrl: typeof this.config.url === "string" ? this.config.url : null,
      controlEnabled: this.config.controlEnabled,
      volumeLimit: this.config.volumeLimit,
      defaultVolumeLimit: this.defaultVolumeLimit,
      players: normalizeRooms(this.players,this.config.playerId).map((p) => ({
        id: p.id,
        name: p.name,
        available: p.available,
      })),
    };
  }
  notify() {
    this.emit("change");
  }
  setVolumeLimit(value) {
    if(!Number.isInteger(value)||value<0||value>100)throw Error('Invalid volume limit');
    this.config.volumeLimit=value;
  }
  async start() {
    if(this.startPromise)return this.startPromise;
    this.startPromise=this.connect();
    try{return await this.startPromise;}finally{this.startPromise=null;}
  }
  async reconnect(){
    if(this.status==='connected'){
      try{await this.refresh();}catch{this.failed('State refresh failed');}
    }else await this.start();
    return this.status==='connected';
  }
  async connect() {
    this.stopped = false;
    clearInterval(this.pollTimer);
    clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.status = "connecting";
    this.notify();
    try {
      await this.transport.connect();
      if (this.stopped) return;
      await this.refresh();
      if (this.stopped) return;
      this.retryCount = 0;
      this.status = "connected";
      this.error = null;
      this.errorCode = null;
      this.pollTimer = setInterval(() => this.scheduleRefresh(),5000);
      this.pollTimer.unref?.();
      this.notify();
      this.emit('player-selected',this.playerId);
    } catch (error) {
      this.lastCause=String(error?.message||error).slice(0,160);
      const auth = {
        20: [
          "Authentication required; configure server-side MA token",
          "auth-required",
        ],
        21: ["Authentication failed; check token", "auth-failed"],
        22: ["Insufficient MA permissions", "permissions"],
      }[error?.code];
      // The server answered but this TuneBox's own player is not registered with it.
      const missing=!auth&&error?.message==="Configured player unavailable";
      this.failed(
        auth?.[0] ||
          (missing?"TuneBox player not found in Music Assistant; check that the local player is running":
          "Connection or player sync failed; check server settings and version"),
        auth?.[1] || (missing?"player-missing":"connection"),
      );
    }
  }
  failed(reason, code = "connection") {
    if (this.stopped) return;
    // 3.30.9: log each lost or failed connection once, with its reason, so the journal shows why.
    if(this.status!=="disconnected"||this.error!==reason)console.warn(`Music Assistant ${this.status==="connected"?"connection lost":"connection failed"}: ${reason} (${code})${this.lastCause?` · ${this.lastCause}`:""}`);
    this.status = "disconnected";
    clearInterval(this.pollTimer);
    this.error = reason;
    this.errorCode = code;
    this.playback = {
      ...this.playback,
      connected: false,
      playing: false,
      observedAt: Date.now(),
    };
    this.transport.close();
    this.notify();
    if (!this.retryTimer) {
      const delay = Math.min(
        10000,
        this.retryMs * 2 ** Math.min(this.retryCount++, 5),
      );
      this.retryTimer = setTimeout(() => this.start(), delay);
      this.retryTimer.unref?.();
    }
  }
  scheduleRefresh() {
    if (this.stopped || this.status === "disconnected") return;
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.refresh().catch(() => this.failed("State refresh failed"));
    }, 150);
  }
  async refresh() {
    if (this.refreshing) {
      this.dirty = true;
      return this.refreshPromise;
    }
    this.refreshing = true;
    let passes=0;
    this.refreshPromise = (async () => {
     try {
      do {
        passes++;
        this.dirty = false;
        const players = await this.transport.command("players/all", {}, {maxItems:256});
        if (!Array.isArray(players)) throw Error("Invalid player list");
        this.players = players;
        if(this.startupFallbackId){
          if(!players.some(p=>p.player_id===this.playerId)&&players.some(p=>p.player_id===this.startupFallbackId&&p.available===true))this.playerId=this.startupFallbackId;
          if(players.some(p=>p.player_id===this.playerId))this.startupFallbackId=null;
        }
        if (this.playerId) {
          if (!players.some((p) => p.player_id === this.playerId))
            throw Error("Configured player unavailable");
          const selected = this.playerId;
          const data = await this.transport.snapshot(selected);
          if (selected === this.playerId) {
            this.queueId = data.queue?.queue_id;
            // 3.30.4: where the queue stands and what Music Assistant already buffers (moves must stay after it).
            this.queueIndex=Number.isInteger(data.queue?.current_index)?data.queue.current_index:null;
            this.queueBuffer=Number.isInteger(data.queue?.index_in_buffer)?data.queue.index_in_buffer:null;
            this.queueActive = !!data.queue && data.queue.active !== false;
            this.queueIds = Array.isArray(data.queueIds) ? data.queueIds : data.queue ? [data.queue.queue_id] : [];
            this.playback = normalizeMusic(data);
            // 3.30.4: remember the last 50 songs heard here, so a shuffle puts them at the back.
            const heard=this.playback.track?.mediaKey;if(heard&&this.playback.track.id!=='none'&&this.recentKeys.at(-1)!==heard){this.recentKeys=[...this.recentKeys.filter(k=>k!==heard),heard].slice(-50);}
            const rooms=normalizeRooms(players,this.localVolumeId),selectedRoom=rooms.find(p=>p.id===selected),local=this.localVolumeRoom(rooms);
            // 3.19: volume and mute always belong to this TuneBox's own player, also in a group or with
            // another room selected. Group and other-room levels stay in Rooms.
            if(local){
              this.playback.volume=local.volume;
              this.playback.muted=local.muted===true;
              const capabilities=new Set(this.playback.capabilities);
              if(local.canVolume&&local.volume!==null)capabilities.add('volume_set');else capabilities.delete('volume_set');
              if(local.canMute)capabilities.add('volume_mute');else capabilities.delete('volume_mute');
              capabilities.delete('volume_mute_soft');
              this.playback.capabilities=[...capabilities];
              this.applySoftMute(local.id);
            }else{
              // 3.26: right after the local player reconnects (after Bluetooth or a restart), players/get can report no
              // volume while the player list already has it (owner's Pi, 2 December 2026). Use the list for this
              // TuneBox's own player, so its volume control does not disappear.
              // 3.26.1: take the selected player from the list itself; on the owner's Pi the configured local id did
              // not match the selected player, so 3.26.0 skipped this fallback.
              const own=selectedRoom?.id===this.localVolumeId&&selectedRoom.type!=='group'?selectedRoom:null;
              this.playback.volume=own?.volume??null;
              this.playback.muted=false;
              this.playback.capabilities=this.playback.capabilities.filter(c=>!c.startsWith('volume_'));
              if(own&&!this.playback.capabilities.includes('volume_set')&&own.available&&own.canVolume&&own.volume!==null){
                this.playback.volume=own.volume;
                this.playback.capabilities=[...this.playback.capabilities,'volume_set'];
              }
              this.applySoftMute(selected);
            }
          }
        }
        this.syncKeepPlaying();
        this.notify();
      } while (this.dirty && !this.stopped && passes<2);
     } finally {
      this.refreshing = false;
      this.refreshPromise = null;
      if(this.dirty&&!this.stopped)this.scheduleRefresh();
     }
    })();
    return this.refreshPromise;
  }
  async selectPlayer(id,{fromRooms=false}={}) {
    if((this.roomCommandBusy||this.controlBusy)&&!fromRooms)throw Error('Wait for the room change to finish.');
    if (!normalizeRooms(this.players,this.config.playerId).some((p) => p.id === id && p.available))
      throw Error("Choose an available player");
    this.playerId = id;
    this.playback = { ...this.playback, connected: false, playing: false };
    await this.refresh();
    this.notify();
    this.emit('player-selected',this.playerId);
  }
  /** 3.30.4: move one waiting song a step, or shuffle the waiting songs in a balanced order, with Music Assistant's own moves. */
  async arrangeQueue(event){
    if(!this.queueId)throw Error('The selected player has no Music Assistant queue.');
    const player=this.players.find(p=>p.player_id===this.playerId),parent=player?.active_group||player?.synced_to;
    if(parent&&parent!==this.playerId&&this.queueId!==parent)throw Error('Select the group leader to edit this queue.');
    if(!Number.isInteger(this.queueIndex))throw Error('Start the queue before changing its order.');
    // Items up to the buffered one are already on their way to the speaker; they keep their place.
    const fixed=Math.max(0,(Number.isInteger(this.queueBuffer)?this.queueBuffer:this.queueIndex)-this.queueIndex);
    if(event.type==='queue-move'){
      const list=this.playback.queue,j=list.findIndex(t=>t.id===event.id);
      if(typeof event.id!=='string'||j<0)throw Error('Queue selection expired. Refresh the queue.');
      if(!validShift(event.shift))throw Error('Choose where the song goes');
      if(j<=fixed||j+event.shift<=fixed)throw Error(j===0?'The current song stays where it is.':'This song is already on its way. It keeps its place.');
      const last=Number.isInteger(this.playback.upcoming)?this.playback.upcoming:list.length-1;
      if(j+event.shift>last)throw Error('This song is already last.');
      await this.transport.command('player_queues/move_item',{queue_id:this.queueId,queue_item_id:event.id,pos_shift:event.shift});
      await this.refresh();return;
    }
    if(this.queueBusy)throw Error('The queue is already being shuffled.');
    this.queueBusy=true;
    try{
      const start=this.queueIndex+1+fixed,raw=await this.transport.command('player_queues/items',{queue_id:this.queueId,limit:shuffleRead,offset:start});
      const items=(Array.isArray(raw)?raw:[]).filter(i=>typeof i?.queue_item_id==='string').map(i=>({id:i.queue_item_id,artist:i.media_item?.artists?.[0]?.name||'',album:i.media_item?.album?.name||'',key:queueItemKey(i)}));
      if(items.length<2)throw Error('There is nothing to shuffle yet.');
      const order=balancedOrder(items,{random:this.random||Math.random,recent:new Set(this.recentKeys)}).slice(0,shuffleWindow);
      const moves=frontMoves(items.map(i=>i.id),order);
      for(const move of moves)await this.transport.command('player_queues/move_item',{queue_id:this.queueId,queue_item_id:move.id,pos_shift:move.shift});
      await this.refresh();
      return {shuffled:Math.min(items.length,shuffleWindow),moves:moves.length};
    }catch(e){await this.refresh().catch(()=>{});throw e;}
    finally{this.queueBusy=false;}
  }
  async control(event) {
    if(this.roomCommandBusy)throw Error('Wait for the room change to finish.');
    if (
      this.status !== "connected" ||
      !this.playback.connected ||
      !this.playerId
    )
      throw Error("Music Assistant player unavailable");
    if (!this.config.controlEnabled)
      throw Error(
        "Music Assistant is read-only; set MA_ALLOW_CONTROL=true on server",
      );
    if(event.type==='play'||event.type==='queue-select'||event.type==='mute'&&event.value===false){
      const rooms=normalizeRooms(this.players,this.config.playerId),owner=roomLeader(rooms,this.playerId);
      if(owner&&(owner.members.length||owner.type==='group')){
        const outputs=roomOutputs(rooms,owner.id);
        if(!outputs.length||outputs.some(p=>!p.available))throw Error('An affected room is unavailable.');
        assertLocalVolumeSafe(this,outputs);
      }
    }
    if(['queue-move','queue-shuffle'].includes(event.type))return this.arrangeQueue(event);
    if(['queue-select','queue-remove'].includes(event.type)) {
      if(typeof event.id!=='string'||event.id==='none'||!this.playback.queue.some(t=>t.id===event.id))throw Error('Queue selection expired. Refresh the queue.');
      if(!this.queueId)throw Error('The selected player has no Music Assistant queue.');
      const player=this.players.find(p=>p.player_id===this.playerId);
      const parent=player?.active_group||player?.synced_to;
      if(parent&&parent!==this.playerId&&this.queueId!==parent)throw Error('Select the group leader to edit this queue.');
      if(event.type==='queue-select')assertLocalVolumeSafe(this);
      if(event.type==='queue-remove'&&event.id===this.playback.queue[this.playback.index]?.id)throw Error('Skip the current track before removing it.');
      await this.transport.command(event.type==='queue-select'?'player_queues/play_index':'player_queues/delete_item',{
        queue_id:this.queueId,...(event.type==='queue-select'?{index:event.id}:{item_id_or_index:event.id}),
      });
      await this.refresh();
      return;
    }
    const map = {
      play: "play",
      pause: "pause",
      next: "next",
      previous: "previous",
      seek: "seek",
      volume: "volume",
      mute: "mute",
    };
    const action = map[event.type];
    if(action==='play'||action==='mute'&&event.value===false)assertLocalVolumeSafe(this);
    if (!action)
      throw Error("Simulation controls are disabled in live music mode");
    let value;
    if (action === "volume") {
      if (!Number.isFinite(event.value)) throw Error("Invalid volume");
      if (!this.playback.capabilities.includes("volume_set"))
        throw Error("Player has no volume control");
      value = Math.max(
        0,
        Math.min(this.config.volumeLimit, Math.round(event.value)),
      );
    }
    if (action === "seek") {
      if (
        !Number.isFinite(event.position) ||
        event.position < 0 ||
        !["seek", "queue_seek"].some((c) => this.playback.capabilities.includes(c))
      )
        throw Error("Seek unavailable");
      const duration = this.playback.queue[0].duration;
      if (!duration) throw Error("Cannot seek without a duration");
      value = Math.min(duration, event.position);
    }
    if (action === "mute") {
      if (
        typeof event.value !== "boolean" ||
        !["volume_mute", "volume_mute_soft"].some((c) => this.playback.capabilities.includes(c))
      )
        throw Error("Mute unavailable");
      value = event.value;
      if (!this.playback.capabilities.includes("volume_mute")) return this.softMuteControl(value);
    }
    try {
      if (action === "seek" && !this.playback.capabilities.includes("seek"))
        await this.transport.queueSeek(this.playback.queueId, value);
      else await this.transport.control(action==="volume"||action==="mute"?this.volumeTarget():this.transportTarget(), action, value);
      await this.refresh();
    } catch {
      throw Error("Music Assistant command failed; command was not retried");
    }
  }
  /** Read-only readiness check when someone switches "Keep the music playing" on.
   * Changes nothing: it asks Music Assistant which sources can suggest similar tracks. */
  async checkKeepPlaying() {
    const own = this.config.playerId;
    if (this.status !== "connected") return {ok: false, reason: "disconnected"};
    if (!this.config.controlEnabled) return {ok: false, reason: "read-only"};
    if (!own || this.playerId !== own || this.queueId !== own) return {ok: false, reason: "not-own-queue"};
    if (this.playback.keepPlaying === null || this.playback.keepPlaying === undefined) return {ok: false, reason: "unsupported-version"};
    let providers = null;
    try {
      const list = await this.transport.command("providers", {}, {maxItems: 128});
      if (Array.isArray(list)) providers = list
        .filter((p) => p && p.available !== false && Array.isArray(p.supported_features) && p.supported_features.includes("similar_tracks"))
        .map((p) => String(p.name || p.domain || p.instance_id || "").slice(0, 40)).filter(Boolean);
    } catch {}
    if (providers === null) return {ok: true, reason: "sources-unknown", providers: [], active: this.playback.keepPlaying};
    if (!providers.length) return {ok: false, reason: "no-similar-sources", providers: []};
    return {ok: true, reason: "ready", providers: [...new Set(providers)].slice(0, 8), active: this.playback.keepPlaying};
  }
  /** Set by the server from the saved preference. Applied to TuneBox's own queue only. */
  wantKeepPlaying(enabled) {
    if (typeof enabled !== "boolean" || enabled === this.keepPlayingWanted) return;
    this.keepPlayingWanted = enabled;
    this.keepPlayingSent = null;
    this.keepPlayingError = null;
    this.syncKeepPlaying();
  }
  syncKeepPlaying() {
    const wanted = this.keepPlayingWanted, queueId = this.queueId, own = this.config.playerId;
    if (wanted === null || this.status !== "connected" || !this.config.controlEnabled) return;
    // Only the local TuneBox player's own queue: never a group or another room's queue.
    if (!own || this.playerId !== own || queueId !== own) return;
    const current = this.playback.keepPlaying;
    if (current === null || current === undefined || current === wanted) { if (current === wanted) this.keepPlayingError = null; return; }
    const key = `${queueId}:${wanted}`;
    if (this.keepPlayingSent === key) return;
    this.keepPlayingSent = key;
    Promise.resolve(this.transport.setKeepPlaying?.(queueId, wanted))
      .then(() => { this.keepPlayingError = null; this.dirty = true; return this.refresh?.(); })
      .catch(() => { this.keepPlayingError = "unsupported"; this.notify?.(); });
  }
  /** A player with volume but no native mute (e.g. Squeezelite in Music Assistant) gets a
   * soft mute: volume 0 while muted, then exactly the previous level back. Never louder. */
  /** This TuneBox's own room, when Music Assistant reports it as available. */
  localVolumeRoom(rooms=normalizeRooms(this.players,this.localVolumeId)) {
    const local=this.localVolumeId&&rooms.find(p=>p.id===this.localVolumeId&&p.type!=='group');
    return local&&local.available?local:null;
  }
  /**
   * 3.28.10 (owner, 9 December 2026: "kan geen muziek skippen vanuit tb, is dat omdat rivo de hoofdspeler is?"):
   * a group member has no queue of its own, so Music Assistant refuses play, pause, skip and seek sent to it. Send
   * them to the group leader whose queue is shown. Volume and mute still belong to this TuneBox's own amplifier.
   */
  transportTarget() {
    const leader=roomLeader(normalizeRooms(this.players,this.localVolumeId),this.playerId);
    return leader&&leader.id!==this.playerId&&leader.available?leader.id:this.playerId;
  }
  volumeTarget() {
    if(!this.localVolumeId||this.players.some(p=>p.player_id===this.localVolumeId&&p.type==='group'))throw Error('Use the local amplifier volume control');
    return this.localVolumeId;
  }
  applySoftMute(selected) {
    const caps = this.playback.capabilities;
    if (caps.includes("volume_mute") || !caps.includes("volume_set") || !Number.isFinite(this.playback.volume)) {
      this.softMute = null;
      return;
    }
    this.playback.capabilities = [...caps, "volume_mute_soft"];
    // Someone raised the volume elsewhere (or another player is selected): the mute has ended.
    // A short grace period covers Music Assistant still reporting the old level right after muting.
    if (this.softMute && (this.softMute.playerId !== selected || (this.playback.volume > 0 && Date.now() - this.softMute.at > 3000))) this.softMute = null;
    this.playback.muted = !!this.softMute;
  }
  async softMuteControl(muted) {
    const playerId = this.volumeTarget();
    try {
      if (muted) {
        if (this.softMute) return;
        const restore = this.playback.volume;
        if (!Number.isFinite(restore)) throw Error("Volume unknown");
        if (restore > 0) await this.transport.control(playerId, "volume", 0);
        this.softMute = {playerId, restore, at: Date.now()};
      } else {
        const saved = this.softMute;
        this.softMute = null;
        if (saved && saved.playerId === playerId && saved.restore > 0 && this.playback.volume === 0)
          await this.transport.control(playerId, "volume", Math.min(saved.restore, this.config.volumeLimit));
      }
      await this.refresh();
    } catch {
      throw Error("Music Assistant command failed; command was not retried");
    }
  }
  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
    clearTimeout(this.retryTimer);
    clearInterval(this.pollTimer);
    this.unsubscribe();
    this.transport.close();
  }
}
