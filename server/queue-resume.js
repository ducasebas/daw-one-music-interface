import {createHash} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {atomicJson,readJson} from '../deploy/manager/io.mjs';
import {bootId} from './boot-rooms.js';
const scope=context=>createHash('sha256').update(JSON.stringify([context.serverUrl,context.localId])).digest('hex');
export class QueueResume{
  constructor({directory,currentBoot=bootId(),now=Date.now,read=readJson,write=atomicJson}={}){
    Object.assign(this,{directory,currentBoot,now,write});this.path=join(directory,'queue-resume.json');this.lastWrite=0;
    const saved=read(this.path,{});this.saved=saved?.schema===1&&typeof saved.itemId==='string'&&typeof saved.mediaKey==='string'&&Number.isFinite(saved.position)&&saved.position>=0?saved:null;
    this.candidate=this.saved&&this.saved.bootId!==currentBoot?this.saved:null;
  }
  status(context,music,multiroom){
    const saved=this.candidate,playback=music?.playback;
    if(!saved||saved.scope!==scope(context)||!multiroom?.localIndependent()||music.playerId!==context.localId||playback?.playing||playback?.queueId!==context.localId)return null;
    const track=playback.queue.find(t=>t.id===saved.itemId&&t.mediaKey===saved.mediaKey);
    return track?{available:true,itemId:saved.itemId,mediaKey:saved.mediaKey,title:track.title,position:Math.floor(saved.position)}:null;
  }
  capture(context,music,multiroom,{force=false}={}){
    if(!music||music.status!=='connected'||!multiroom.localIndependent()||music.playerId!==context.localId||music.playback.queueId!==context.localId)return false;
    if(this.status(context,music,multiroom))return false;
    const p=music.playback,track=p.queue[p.index||0];if(!track||track.id==='none'||!track.duration||!track.mediaKey)return false;
    const now=this.now();if(!force&&this.saved?.itemId===track.id&&now-this.lastWrite<10000)return false;
    const elapsed=p.playing&&Number.isFinite(p.observedAt)?Math.max(0,Math.min(10,(now-p.observedAt)/1000)):0;
    const value={schema:1,bootId:this.currentBoot,scope:scope(context),itemId:track.id,mediaKey:track.mediaKey,position:Math.max(0,Math.min(track.duration-1,(p.position||0)+elapsed))};
    try{mkdirSync(this.directory,{recursive:true,mode:0o700});this.write(this.path,value);this.saved=value;this.lastWrite=now;if(p.playing)this.candidate=null;return true;}catch{return false;}
  }
  async resume(context,music,multiroom,expected){
    const before=this.status(context,music,multiroom);
    if(!before||expected!==before.mediaKey)throw Error('The saved queue or selected room changed.');
    await music.refresh();const current=this.status(context,music,multiroom);
    if(!current||current.mediaKey!==before.mediaKey||!music.config.controlEnabled)throw Error('The saved queue is unavailable or read-only.');
    const rooms=multiroom.status(),local=rooms.rooms.find(p=>p.id===context.localId);
    if(!local?.available||!Number.isFinite(local.volume)||local.volume>music.config.volumeLimit)throw Error('Lower TuneBox volume before continuing.');
    await music.transport.command('player_queues/play_index',{queue_id:context.localId,index:current.itemId,seek_position:current.position,fade_in:true});
    this.candidate=null;await music.refresh();return {resumed:true};
  }
}
