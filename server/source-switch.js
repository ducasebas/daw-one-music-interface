/** Never pause another room, replace its queue, or silently retry an audible change. */
export class SourceSwitch{
 constructor({context,manage,pauseLocal,probeMusic=async()=>undefined,onChange=()=>{}}){Object.assign(this,{context,manage,pauseLocal,probeMusic,onChange});this.pending=null;}
 async select(source){
  if(!['spotify','bluetooth','music-assistant'].includes(source))throw Error('Choose a supported music source.');
  if(this.pending)throw Error('Wait for the source change to finish.');
  const initial=this.context();
  if(initial.blocked)throw Error('Finish the running device operation before changing sources.');
  if(source==='spotify'&&initial.spotifyActive||source==='bluetooth'&&initial.bluetoothActive)return;
  this.pending=source;this.onChange();
  try{
   const reachable=await this.probeMusic(),state={...this.context()};
   if(state.blocked)throw Error('Finish the running device operation before changing sources.');
   if(reachable===false){state.musicConfigured=false;state.localPlaying=false;}
   if(!state.spotifyActive&&!state.spotifyPreferred&&!state.bluetoothActive&&state.musicConfigured&&!state.independent)throw Error('Remove only TuneBox from its group in Rooms before changing source. Other rooms keep playing.');
   if(state.spotifyActive||state.spotifyPreferred)await this.manage({command:'spotify-stop',args:{confirmed:true}});
   else if(state.bluetoothActive)await this.manage({command:'bluetooth-stop',args:{}});
   else if(state.localPlaying)await this.pauseLocal();
   if(source==='spotify')await this.manage({command:'spotify-start',args:{confirmed:true}});
   else if(source==='bluetooth')await this.manage({command:'bluetooth-start',args:{confirmed:true}});
  }finally{this.pending=null;this.onChange();}
 }
}
