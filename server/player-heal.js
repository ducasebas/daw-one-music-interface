/** 3.30.9 (owner, 31 December 2026: "heel instabiel dit"): when the Music Assistant server answers but this
 * TuneBox's own player is missing from its player list (often after a hard power loss), reconnect only this
 * player once, through the device manager's existing guarded "music-player-server" command (amplifier at zero,
 * refused while another source or a measurement runs). One attempt per missing spell, and at most one per
 * ten minutes, so a player that stays missing is never restarted in a loop. */
export class PlayerHeal {
 constructor({music,manage,blocked=()=>false,log=()=>{},now=()=>Date.now(),graceMs=20000,spacingMs=600000}){
  Object.assign(this,{music,manage,blocked,log,now,graceMs,spacingMs});
  this.missingSince=null;this.lastAttempt=null;this.running=false;this.result=null;
 }
 update(){
  const m=this.music;
  if(!m||m.errorCode!=='player-missing'||m.stopped){this.missingSince=null;return false;}
  const t=this.now();
  if(this.missingSince===null){this.missingSince=t;return false;}
  if(this.running||t-this.missingSince<this.graceMs)return false;
  // The PD startup guard keeps the player stopped on purpose: reconnecting cannot help, power setup must be repaired.
  if(this.blocked())return false;
  if(this.lastAttempt!==null&&t-this.lastAttempt<this.spacingMs)return false;
  const url=typeof m.config?.url==='string'?m.config.url:null;
  if(!url)return false;
  this.lastAttempt=t;this.running=true;
  this.log('Music Assistant answers but this TuneBox player is missing; reconnecting only this player once.');
  Promise.resolve().then(()=>this.manage({command:'music-player-server',args:{url,confirmed:true}}))
   .then(()=>{this.result='reconnected';this.log('Local player reconnected; retrying Music Assistant.');return m.reconnect?.();})
   .catch(e=>{this.result='failed';this.log('Automatic player reconnection failed: '+String(e?.message||e).slice(0,200));})
   .finally(()=>{this.running=false;});
  return true;
 }
 state(){return {lastAttempt:this.lastAttempt,running:this.running,result:this.result};}
}
