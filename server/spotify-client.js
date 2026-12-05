import {readJson} from '../deploy/manager/io.mjs';
import {spotifyPlayback} from '../shared/spotify.js';

/** Local, event-driven Soloist adapter. No account keys enter this process or its snapshots. */
export class SpotifyClient{
 constructor({read=()=>({...readJson('/run/daw-one-spotify/setup.json',{}),...readJson('/run/daw-one-spotify/source.json',{})}),Socket=globalThis.WebSocket,onChange=()=>{},now=()=>performance.now()}={}){
  Object.assign(this,{read,Socket,onChange,now});this.source={};this.state={};this.connected=false;this.loggedIn=false;this.socket=null;this.pending=null;this.closed=false;this.retryAt=0;
 }
 start(){this.refresh();this.timer=setInterval(()=>this.refresh(),2000);this.timer.unref?.();}
 refresh(){
  const s=this.read()||{};
  if(!s.active||s.sessionId!==this.source.sessionId){this.disconnect();this.retryAt=0;this.state={};this.loggedIn=false;}
  this.source=s;
  if(s.active&&!this.socket&&this.now()>=this.retryAt&&Number.isInteger(s.port)&&s.port>=1024&&s.port<=65535){
   const ws=this.socket=new this.Socket('ws://127.0.0.1:'+s.port);this.connectTimer=setTimeout(()=>{if(!this.connected)this.disconnect();},4000);this.connectTimer.unref?.();
   ws.addEventListener('open',()=>{if(this.socket!==ws)return;clearTimeout(this.connectTimer);this.connected=true;this.onChange();});
   ws.addEventListener('message',e=>{if(this.socket!==ws)return;try{if(typeof e.data!=='string'||e.data.length>262144)throw Error();this.receive(JSON.parse(e.data));}catch{this.disconnect();}});
   ws.addEventListener('error',()=>{if(this.socket===ws)this.disconnect();});
   ws.addEventListener('close',()=>{if(this.socket===ws)this.disconnect();});
  }
 }
 receive(event){
  const {type}=event;
  if(type==='auth_state'){this.loggedIn=event.logged_in===true;if(this.loggedIn){if(typeof event.is_active==='boolean')this.state={...this.state,is_active:event.is_active};this.socket.send(JSON.stringify({type:'command',command:'get_state'}));this.socket.send(JSON.stringify({type:'command',command:'get_queue',limit:80}));}else this.state={};}
  else if(type==='playback_state')this.state={...this.state,...event};
  else if(type==='track_changed')this.state={...this.state,item:event.item,position:{position_ms:0,timestamp_ms:Date.now()}};
  else if(type==='playback_changed'){this.state={...this.state,status:event.status};this.socket.send(JSON.stringify({type:'command',command:'get_state'}));}
  else if(type==='device_changed'&&typeof event.is_active==='boolean'){this.state={...this.state,is_active:event.is_active,...(!event.is_active?{status:'idle',available_actions:{}}:{})};if(event.is_active)this.socket.send(JSON.stringify({type:'command',command:'get_state'}));}
  else if(type==='position_sync')this.state={...this.state,position:event.position};
  else if(type==='queue_changed')this.state={...this.state,upcoming:Array.isArray(event.upcoming)?event.upcoming.slice(0,80):[]};
  else if(type==='command_result'&&this.pending?.command===event.command){clearTimeout(this.pending.timer);this.pending.resolve();this.pending=null;}
  else if(type==='error'&&this.pending){clearTimeout(this.pending.timer);this.pending.reject(Error('Spotify did not accept this action. Check the current playback restrictions.'));this.pending=null;}
  this.onChange();
 }
 status(){const ready=this.connected&&this.loggedIn&&this.state.is_active!==false;return {supported:this.source.supported===true,installed:this.source.installed===true,configured:this.source.configured===true,preferred:this.source.preferred===true,active:this.source.active===true,sessionId:this.source.sessionId||null,connected:ready,phase:this.source.phase||'off',playback:spotifyPlayback(this.state,ready)};}
 async control(event){
  const p=this.status();if(!p.active||!p.connected||event.sourceId!==p.sessionId)throw Error('Spotify source changed. Use the current controls.');
  if(this.pending)throw Error('Wait for Spotify to finish the previous action.');
  if(!p.playback.capabilities.includes(event.type))throw Error('This Spotify action is not available for the current track.');
  const command={next:'skip_next',previous:'skip_prev'}[event.type]||event.type;
  const message={type:'command',command};
  if(event.type==='seek'){if(!Number.isFinite(event.position)||event.position<0||!p.playback.queue[0].duration||event.position>p.playback.queue[0].duration)throw Error('Choose a position within the current track.');message.position_ms=Math.round(event.position*1000);}
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.pending=null;reject(Error('Spotify is taking too long. Try the action again.'));},8000);this.pending={command,resolve,reject,timer};try{this.socket.send(JSON.stringify(message));}catch{clearTimeout(timer);this.pending=null;reject(Error('Spotify connection was lost.'));}});
 }
 disconnect(){clearTimeout(this.connectTimer);const ws=this.socket;this.socket=null;this.connected=false;this.retryAt=this.now()+3000;if(this.pending){clearTimeout(this.pending.timer);this.pending.reject(Error('Spotify connection was lost.'));this.pending=null;}ws?.close();}
 close(){this.closed=true;clearInterval(this.timer);this.disconnect();}
}
