import {normalizeRooms,roomLeader,roomOutputs} from '../shared/multiroom.js';
import { createHash } from "node:crypto";
import { mediaKinds, publicMedia,mediaSources,musicSources,mediaImage } from "../shared/media.js";
import {validPlaylistUrl} from "../shared/share.js";
import {trackGenres} from "../shared/automatic-dsp.js";
export const searchPage = 12;
const plain=(v,max)=>typeof v==='string'?v.replace(/<[^>]*>/g,' ').replace(/&(amp|quot|#39|lt|gt);/g,m=>({'&amp;':'&','&quot;':'"','&#39;':"'",'&lt;':'<','&gt;':'>'})[m]).replace(/\s+/g,' ').trim().slice(0,max):'';
const sentences=(v,max)=>{const t=plain(v,4000);if(t.length<=max)return t;const cut=t.slice(0,max),end=Math.max(cut.lastIndexOf('. '),cut.lastIndexOf('! '),cut.lastIndexOf('? '));return end>max*.4?cut.slice(0,end+1):cut.replace(/\s+\S*$/,'')+'…';};
/** 3.20: the facts shown on the back of the cover, from Music Assistant items (track, album, artist). */
export function aboutFacts(track,album,artist){
  const year=[album?.year,track?.album?.year,track?.year].find(y=>Number.isInteger(y)&&y>1800&&y<3000)||null;
  const type=['album','single','ep','compilation','live','soundtrack'].includes(album?.album_type)?album.album_type:null;
  const genres=trackGenres(album?.metadata?.genres||track?.metadata?.genres||artist?.metadata?.genres).slice(0,4);
  return {
    album:{name:plain(album?.name||track?.album?.name,120),year,type,label:plain(album?.metadata?.label,80)||null,
      text:sentences(album?.metadata?.description||album?.metadata?.review,420)},
    artist:{name:plain(artist?.name||track?.artists?.[0]?.name,120),text:sentences(artist?.metadata?.description,420)},
    genres,
    popularity:Number.isFinite(track?.metadata?.popularity)?Math.max(0,Math.min(100,Math.round(track.metadata.popularity))):null,
  };
}
/** 3.20.1: a short album story from Wikipedia when Music Assistant has no album description (artists stay with
 * Music Assistant; the artist branch is kept for matching tests and possible later use).
 * Only the album and artist names are sent; a page counts only when its title matches and its description says
 * it is an album or a music artist. The interface language comes first, English second. */
const fold=v=>String(v||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s*[([].*?[)\]]\s*/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
const albumWords=/\b(album|ep|soundtrack|compilation|mixtape|live album|studioalbum|verzamelalbum|compilatie|livealbum)\b/i;
const artistWords=/\b(band|singer|musician|rapper|songwriter|group|duo|trio|dj|composer|producer|orchestra|ensemble|zanger|zangeres|muzikant|groep|componist|artiest|orkest|producent|singer-songwriter|popgroep|rockband)\b/i;
export async function wikipediaStory({kind,name,artist,lang='en',fetch=globalThis.fetch,timeoutMs=6000}){
  name=String(name||'').replace(/\s+-\s+.*$/,'').trim();const want=fold(name);if(!want||typeof fetch!=='function')return null;
  const get=async url=>{const r=await fetch(url,{headers:{'User-Agent':'TuneBox (open-source music player)','Accept':'application/json'},signal:AbortSignal.timeout(timeoutMs)});if(!r.ok)throw Error('Wikipedia HTTP '+r.status);return r.json();};
  for(const l of [...new Set([lang,'en'])]){
    try{
      const q=kind==='album'?`${name} ${artist||''} album`:`${name}`;
      const found=await get(`https://${l}.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(q.trim())}&limit=10`);
      const pages=Array.isArray(found?.pages)?found.pages:[];
      const fits=p=>{const title=fold(p?.title),excerpt=String(p?.excerpt||'').replace(/<[^>]*>/g,' '),about=String(p?.description||'')||excerpt;
        if(kind==='artist')return title===want&&artistWords.test(about);
        return (title===want||title.startsWith(want+' '))&&albumWords.test(about)&&(!artist||fold(about+' '+excerpt).includes(fold(artist)));};
      const page=pages.find(fits);
      if(!page||typeof page.key!=='string')continue;
      const sum=await get(`https://${l}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page.key)}`);
      if(!sum||sum.type==='disambiguation'||typeof sum.extract!=='string'||!sum.extract.trim())continue;
      const url=sum.content_urls?.desktop?.page;
      return {text:sentences(sum.extract,420),source:'Wikipedia',lang:l,url:typeof url==='string'&&/^https:\/\/[a-z-]+\.wikipedia\.org\//.test(url)?url:null};
    }catch{}
  }
  return null;
}
export class MusicLibrary {
  constructor(service,{fetch=globalThis.fetch}={}) {
    this.service = service;
    this.fetch = fetch;
    this.items = new Map();
    this.pages = new Map();
  }
  /** 3.19: a short preview of the owner's Spotify playlist for the share dialog: name, cover,
   * the most frequent artists, the first songs and genres. Read-only; cached for ten minutes. */
  async sharePlaylist(url) {
    const clean=validPlaylistUrl(url);if(!clean)return null;
    const id=clean.split('/').pop(),cached=this.sharePreview;
    if(cached&&cached.id===id&&Date.now()-cached.at<600000)return cached.value;
    const playlist=await this.service.transport.command('music/item_by_uri',{uri:'spotify://playlist/'+id});
    if(!playlist||typeof playlist!=='object')throw Error('Playlist unavailable');
    let tracks=[];
    try{const list=await this.service.transport.command('music/playlists/playlist_tracks',{item_id:playlist.item_id,provider_instance_id_or_domain:playlist.provider},{maxItems:500});tracks=Array.isArray(list)?list:Array.isArray(list?.items)?list.items:[];}catch{}
    const count=new Map(),genres=new Map();
    for(const t of tracks){for(const a of (t.artists||[]).slice(0,2))if(a?.name)count.set(a.name,(count.get(a.name)||0)+1);for(const g of trackGenres(t.metadata?.genres||t.genres))genres.set(g,(genres.get(g)||0)+1);}
    const top=m=>[...m.entries()].sort((a,b)=>b[1]-a[1]).map(([k])=>String(k).slice(0,60));
    const value={name:String(playlist.name||'Playlist').slice(0,120),owner:String(playlist.owner||'').slice(0,80),artwork:mediaImage(playlist)?'/api/artwork/'+mediaImage(playlist):null,
      tracks:tracks.length||null,artists:top(count).slice(0,4),genres:top(genres).slice(0,3),
      songs:tracks.slice(0,3).map(t=>({title:String(t.name||'').slice(0,120),artist:(t.artists||[]).map(a=>a?.name).filter(Boolean).join(', ').slice(0,120)})).filter(t=>t.title)};
    this.sharePreview={id,at:Date.now(),value};
    return value;
  }
  /** 3.20: facts for the back of the album cover: album year, type, label, genres and description,
   * and a short artist biography, read from Music Assistant's metadata for the current song.
   * Read-only; cached per song for ten minutes. Missing metadata simply leaves fields empty. */
  async about(mediaKey,{lang='en',online=true}={}) {
    const s=this.service,current=s.playback?.queue?.[s.playback?.index||0];
    if(typeof mediaKey!=='string'||!/^[a-f0-9]{64}$/.test(mediaKey)||mediaKey!==current?.mediaKey)throw Error('The song changed.');
    lang=['en','nl'].includes(lang)?lang:'en';
    const cacheKey=mediaKey+':'+lang+':'+(online?1:0);
    this.aboutCache??=new Map();
    const hit=this.aboutCache.get(cacheKey);if(hit&&Date.now()-hit.at<600000)return hit.value;
    if(s.status!=='connected'||!s.queueId)throw Error('Music Assistant is unavailable');
    const queue=await s.transport.command('player_queues/get',{queue_id:s.queueId});
    const item=queue?.current_item?.media_item;
    if(!item||typeof item.uri!=='string'||createHash('sha256').update(item.uri).digest('hex')!==mediaKey)throw Error('The song changed.');
    const full=async uri=>{if(typeof uri!=='string'||uri.length>2048)return null;try{const v=await s.transport.command('music/item_by_uri',{uri});return v&&typeof v==='object'?v:null;}catch{return null;}};
    const [album,artist]=await Promise.all([full(item.album?.uri),full(item.artists?.[0]?.uri)]);
    const value=aboutFacts(item,album,artist);
    // 3.20.1: Music Assistant often has no album description; then ask Wikipedia (Display → Album stories from Wikipedia).
    // The artist always comes from Music Assistant's own metadata (owner's choice, 1 December 2026).
    if(online&&!value.album.text&&value.album.name){
      const a=await wikipediaStory({kind:'album',name:value.album.name,artist:value.artist.name,lang,fetch:this.fetch});
      if(a)Object.assign(value.album,{text:a.text,source:a.source,url:a.url});
    }
    this.aboutCache.set(cacheKey,{at:Date.now(),value});
    if(this.aboutCache.size>40)this.aboutCache.delete(this.aboutCache.keys().next().value);
    return value;
  }
  remember(item) {
    if (
      !item ||
      !["album", "artist", "track", "playlist", "radio"].includes(
        item.media_type,
      ) ||
      typeof item.uri !== "string" ||
      item.uri.length > 2048
    )
      return null;
    const key = createHash("sha256")
      .update(item.media_type + ":" + item.uri)
      .digest("hex")
      .slice(0, 24);
    this.items.delete(key);
    this.items.set(key, {
      item: {
        uri: item.uri,
        item_id: item.item_id,
        provider: item.provider,
        media_type: item.media_type,
        available: item.available,
      },
      at: Date.now(),
    });
    while (this.items.size > 400)
      this.items.delete(this.items.keys().next().value);
    return publicMedia(item, key);
  }
  get(id) {
    const entry = this.items.get(id);
    if (!entry || Date.now() - entry.at > 600000)
      throw Error("Selectie verlopen; laad de bibliotheek opnieuw");
    return entry.item;
  }
  async browse({
    kind = "albums",
    q = "",
    offset = 0,
    parent = "",
    favorite = false,
    source = "all",
  }) {
    if (this.service.status !== "connected")
      throw Error("Music Assistant is niet verbonden");
    if (
      !(mediaKinds.includes(kind) || (kind === "all" && q.trim())) || !musicSources.includes(source) ||
      !Number.isInteger(offset) ||
      offset < 0 ||
      offset > 100000 ||
      typeof q !== "string" ||
      q.length > 120
    )
      throw Error("Ongeldige bibliotheekquery");
    const key = JSON.stringify([kind, q, offset, parent, favorite, source]);
    const cached = this.pages.get(key);
    if (cached && Date.now() - cached.at < 20000) return cached.result;
    let raw,nextOffset,sourceMore;
    if (parent) {
      const item = this.get(parent);
      const commands = {
        album: "music/albums/album_tracks",
        artist: "music/artists/artist_albums",
        playlist: "music/playlists/playlist_tracks",
      };
      if (!commands[item.media_type])
        throw Error("Geen onderliggende muziek beschikbaar");
      const rows = await this.service.transport.command(
        commands[item.media_type],
        {
          item_id: item.item_id,
          provider_instance_id_or_domain: item.provider,
        },
        { maxItems: 1000 },
      );
      raw = (Array.isArray(rows) ? rows : []).slice(offset, offset + 4);
    } else if (q.trim()) {
      // 3.17.6: search shows real result pages (12 at a time) and can be filtered to one kind.
      const types = kind === "all" ? ["tracks","albums","artists","playlists","radios"] : [kind];
      const found = await this.service.transport.command("music/search", {
        search_query: q.trim(),
        media_types: types.map((type) => type.slice(0, -1)),
        limit: kind === "all" ? 12 : 40,
      });
      raw = types
        .flatMap((type) => (Array.isArray(found?.[type]) ? found[type] : []))
        .slice(offset, offset + searchPage + 1);
    } else if(source!=='all'){
      raw=[];let cursor=offset,ended=false;
      for(let pass=0;pass<10&&raw.length<4&&!ended;pass++){
        const response=await this.service.transport.command(`music/${kind}/library_items`,{limit:20,offset:cursor,...(favorite?{favorite:true}:{})});const rows=Array.isArray(response)?response:response?.items;if(!Array.isArray(rows))throw Error('Unexpected library response');
        for(let i=0;i<rows.length;i++){if(mediaSources(rows[i]).includes(source)){raw.push(rows[i]);if(raw.length===4){nextOffset=cursor+i;break;}}}
        if(raw.length<4){cursor+=rows.length;nextOffset=cursor;ended=rows.length<20;}
      }
      sourceMore=raw.length>3||!ended;
    } else
      raw = await this.service.transport.command(
        `music/${kind}/library_items`,
        { limit: 4, offset, ...(favorite ? { favorite: true } : {}) },
      );
    if(source!=='all'&&(parent||q.trim()))raw=(Array.isArray(raw)?raw:raw?.items||[]).filter(i=>mediaSources(i).includes(source));
    const list = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.items)
        ? raw.items
        : null;
    if (!list) throw Error("Onverwacht bibliotheekantwoord");
    const page = q.trim() && !parent ? searchPage : 3;
    const result = {
      items: list
        .slice(0, page)
        .map((i) => this.remember(i))
        .filter(Boolean),
      hasMore: sourceMore??list.length > page,
      offset,
      limit: page,
      source: "music-assistant",
      ...(source!=="all"?{filter:source,nextOffset}:{}),
    };
    this.pages.set(key, { at: Date.now(), result });
    while (this.pages.size > 40)
      this.pages.delete(this.pages.keys().next().value);
    return result;
  }
  /** 3.26.1: cover art for a Bluetooth song. The device sends only title and artist; Music Assistant's search finds the
   * matching track. Only a close match counts (same title, and the artist when one is given); otherwise null. */
  async artworkFor(title,artist=''){
    if(this.service.status!=='connected')return null;
    if(typeof title!=='string'||typeof artist!=='string')return null;
    title=title.trim().slice(0,160);artist=artist.trim().slice(0,160);if(!title)return null;
    const norm=v=>String(v||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/\s*[\(\[][^)\]]*[\)\]]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
    const key=norm(title)+'|'+norm(artist);
    this.artworkCache??=new Map();if(this.artworkCache.has(key))return this.artworkCache.get(key);
    let found=null;
    try{
      const result=await this.service.transport.command('music/search',{search_query:(artist?artist+' ':'')+title,media_types:['track'],limit:8});
      const rows=Array.isArray(result?.tracks)?result.tracks:[];
      const wantTitle=norm(title),wantArtist=norm(artist);
      const artistsOf=t=>(Array.isArray(t?.artists)?t.artists:[]).map(a=>norm(a?.name)).filter(Boolean);
      const match=rows.find(t=>norm(t?.name)===wantTitle&&(!wantArtist||artistsOf(t).some(a=>a===wantArtist||wantArtist.includes(a)||a.includes(wantArtist))));
      const item=match&&this.remember(match);
      found=typeof item?.artwork==='string'&&/^\/api\/artwork\/[a-f0-9]{64}$/.test(item.artwork)?item.artwork:null;
    }catch{found=null;}
    this.artworkCache.set(key,found);while(this.artworkCache.size>60)this.artworkCache.delete(this.artworkCache.keys().next().value);
    return found;
  }
  /** Tracks queued after the one that plays now (what a replace would throw away). */
  upcoming() {
    const q = this.service.playback?.queue;
    return Array.isArray(q) ? q.filter((t, i) => i > 0 && t && t.id !== "none").length : 0;
  }
  async startRadio(mediaKey,{confirmReplace=false}={}){
    const s=this.service,current=s.playback?.queue?.[s.playback?.index||0];
    if(typeof mediaKey!=='string'||!/^[a-f0-9]{64}$/.test(mediaKey)||mediaKey!==current?.mediaKey)throw Error('The song changed. Open radio again.');
    if(s.status!=='connected'||!s.config.controlEnabled||!s.queueId)throw Error('Music Assistant is unavailable or read-only');
    const playerId=s.playerId,queueId=s.queueId;
    const queue=await s.transport.command('player_queues/get',{queue_id:queueId});
    if(s.playerId!==playerId||s.queueId!==queueId||s.playback?.queue?.[s.playback?.index||0]?.mediaKey!==mediaKey)throw Error('The song or room changed. Open radio again.');
    const item=queue?.current_item?.media_item;
    if(!item||item.media_type!=='track'||typeof item.uri!=='string'||createHash('sha256').update(item.uri).digest('hex')!==mediaKey)throw Error('Radio needs the current Music Assistant song.');
    const seed=this.remember(item);if(!seed)throw Error('This song cannot be used for radio.');
    // 3.21: track radio keeps the current song playing and fills the queue after it ("replace_next").
    // enqueue rechecks every room's volume and the shared queue immediately before the mutation.
    const result=await this.enqueue(seed.id,'replace_next',{confirmReplace,radioMode:true});
    // Music Assistant may start the radio with the seed song itself; it is already playing, so drop that copy.
    await this.dropNextCopy(queueId,item.uri);
    return result;
  }
  async dropNextCopy(queueId,uri){
    const s=this.service;
    try{
      const now=await s.transport.command('player_queues/get',{queue_id:queueId});
      const at=Number.isInteger(now?.current_index)?now.current_index:null;
      if(at!=null&&now?.current_item?.media_item?.uri===uri){
        const list=await s.transport.command('player_queues/items',{queue_id:queueId,limit:1,offset:at+1});
        const next=(Array.isArray(list)?list:list?.items||[])[0];
        if(next?.media_item?.uri===uri&&typeof next.queue_item_id==='string'){await s.transport.command('player_queues/delete_item',{queue_id:queueId,item_id_or_index:next.queue_item_id});await s.refresh();}
      }
    }catch{}
  }
  /** 3.26: a tap on the lit track radio switch stops it (owner, 2 December 2026). The current song keeps playing; the
   * songs the radio queued after it are removed and Music Assistant gets no radio source to fill from. */
  async stopRadio(mediaKey){
    const s=this.service,current=s.playback?.queue?.[s.playback?.index||0];
    if(typeof mediaKey!=='string'||!/^[a-f0-9]{64}$/.test(mediaKey)||mediaKey!==current?.mediaKey)throw Error('The song changed. Try again.');
    if(s.status!=='connected'||!s.config.controlEnabled||!s.queueId)throw Error('Music Assistant is unavailable or read-only');
    const queueId=s.queueId,queue=await s.transport.command('player_queues/get',{queue_id:queueId});
    const item=queue?.current_item?.media_item;
    if(!item||typeof item.uri!=='string'||createHash('sha256').update(item.uri).digest('hex')!==mediaKey)throw Error('The song changed. Try again.');
    const seed=this.remember(item);if(!seed)throw Error('This song cannot be kept playing.');
    // Quiet path: replace what waits after the current song with nothing new (no radio mode), then drop the copy.
    await this.enqueue(seed.id,'replace_next',{confirmReplace:true});
    await this.dropNextCopy(queueId,item.uri);
    // If Music Assistant still keeps a radio source, start the song again without radio at the same position.
    const after=await s.transport.command('player_queues/get',{queue_id:queueId}).catch(()=>null);
    if(Array.isArray(after?.radio_source)&&after.radio_source.length){
      const position=Number.isFinite(after.elapsed_time)?after.elapsed_time:0;
      await this.enqueue(seed.id,'replace',{confirmReplace:true});
      if(position>2)await s.transport.command('player_queues/seek',{queue_id:queueId,position:Math.round(position)}).catch(()=>{});
      await s.refresh();
    }
    return {ok:true};
  }
  async enqueue(id, option, {confirmReplace = false,radioMode=false} = {}) {
    if (!["replace", "next", "add", "replace_next"].includes(option))
      throw Error("Onbekende wachtrijactie");
    // Someone may have queued music: replacing it needs an explicit choice.
    const waiting = (option === "replace" || option === "replace_next") && confirmReplace !== true ? this.upcoming() : 0;
    if (waiting > 0) {
      const e = Error("The queue has music waiting. Choose play next, add to the end, save it first, or replace it.");
      e.code = "queue-not-empty"; e.upcoming = waiting; e.status = 409;
      throw e;
    }
    const item = this.get(id),
      s = this.service;
    if (
      s.status !== "connected" ||
      !s.playback.connected ||
      !s.playerId ||
      !s.config.controlEnabled
    )
      throw Error("Speler niet beschikbaar of alleen-lezen");
    if (item.available === false || item.media_type === "artist")
      throw Error("Kies een beschikbaar album, nummer, playlist of station");
    if (
      !Number.isFinite(s.playback.volume) ||
      s.playback.volume > s.config.volumeLimit
    )
      throw Error("Controleer of verlaag eerst het spelervolume");
    const player = s.players.find((p) => p.player_id === s.playerId);
    if (!player || player.available === false)
      throw Error("Geselecteerde speler niet beschikbaar");
    const parent=player.active_group||player.synced_to;
    if (parent && parent !== s.playerId && (!s.queueId||s.queueId!==parent||!s.players.some(p=>p.player_id===parent&&p.available!==false)))
      throw Error("Bedien de groepsleider voor deze wachtrij");
    const rooms=normalizeRooms(s.players),owner=roomLeader(rooms,s.playerId);
    if(owner&&(owner.members.length||owner.type==='group')){
      const outputs=roomOutputs(rooms,owner.id);
      if(!outputs.length||outputs.some(p=>!p.available||!Number.isFinite(p.volume)||p.volume>s.config.volumeLimit))throw Error('Lower every affected room to the saved volume limit before starting or grouping music.');
    }
    // External inputs use the selected player's own queue. A known active group
    // parent uses the shared queue, so a member remains a useful control target.
    const queue = parent&&parent!==s.playerId?s.queueId:s.playerId;
    await s.transport.command("player_queues/play_media", {
      queue_id: queue,
      media: item.uri,
      option,
      ...(radioMode?{radio_mode:true}:{}),
    });
    await s.refresh();
    return { ok: true }; // Mutations are never retried.
  }
  /** Save the current queue (from the playing track on) as a Music Assistant playlist. */
  async saveQueue(name) {
    const s = this.service;
    if (s.status !== "connected" || !s.config.controlEnabled || !s.queueId) throw Error("Music Assistant is unavailable or read-only");
    const title = typeof name === "string" && name.trim() ? name.trim().slice(0, 80) : `TuneBox queue ${new Date().toISOString().slice(0, 16).replace("T", " ")}`;
    const queue = await s.transport.command("player_queues/get", { queue_id: s.queueId });
    const start = Number.isInteger(queue?.current_index) && queue.current_index > 0 ? queue.current_index : 0;
    const items = await s.transport.command("player_queues/items", { queue_id: s.queueId, limit: 500, offset: start }, { maxItems: 500 });
    const uris = (Array.isArray(items) ? items : []).map((i) => i?.media_item?.uri || i?.uri).filter((u) => typeof u === "string" && u.length < 512);
    if (!uris.length) throw Error("The queue has no tracks to save");
    const playlist = await s.transport.command("music/playlists/create_playlist", { name: title });
    const playlistId = playlist?.item_id;
    if (playlistId === undefined || playlistId === null) throw Error("Music Assistant did not create the playlist");
    await s.transport.command("music/playlists/add_playlist_tracks", { db_playlist_id: playlistId, uris });
    this.pages.clear();
    return { saved: uris.length, name: title };
  }
  async favorite(id,enabled){
    if(typeof enabled!=='boolean')throw Error('Choose a favorite state');
    const item=this.get(id),s=this.service;
    if(s.status!=='connected'||!s.config.controlEnabled)throw Error('Music Assistant is unavailable or read-only');
    if(enabled)await s.transport.command('music/favorites/add_item',{item:item.uri});
    else{
      const local=item.provider==='library'?item:await s.transport.command('music/get_library_item',{media_type:item.media_type,item_id:item.item_id,provider_instance_id_or_domain:item.provider});
      if(!local||local.provider!=='library'||!['string','number'].includes(typeof local.item_id))throw Error('Reload the library before removing this favorite');
      await s.transport.command('music/favorites/remove_item',{media_type:item.media_type,library_item_id:local.item_id});
    }
    this.pages.clear();return {saved:true};
  }
}
