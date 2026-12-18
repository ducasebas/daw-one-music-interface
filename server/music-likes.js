/** Optional MA linked-account favourites, on the existing live state channel. */
const states=new Set(['ready','pending','liked','partial','error','interrupted','no_track']);
const keyPattern=/^[a-f0-9]{64}$/;
export function musicLikeState(music){
 const player=music?.players?.find(p=>p.player_id===music.playerId);
 const value=player?.extra_attributes?.music_synergy_like;
 if(!value||!states.has(value.state))return null;
 return {available:value.available===true,key:keyPattern.test(value.key)?value.key:null,state:value.state,
  title:typeof value.title==='string'?value.title.slice(0,256):'',
  artist:typeof value.artist==='string'?value.artist.slice(0,256):'',
  accounts:Array.isArray(value.accounts)?value.accounts.slice(0,16).map(a=>({
   domain:['spotify','tidal'].includes(a.domain)?a.domain:'music',
   state:['saved','pending','no_match','ambiguous','authentication_required','unavailable','timeout','not_confirmed','failed'].includes(a.state)?a.state:'failed'})):[]};
}

/** 3.30.1: one add-only Like of the song that plays now, shared by TuneBox and owner phones. */
export async function likeCurrent(body,{music,requireTarget,rooms}){
 if(!music||music.status!=='connected'||!music.config.controlEnabled)throw Error('Music Assistant is unavailable or read-only.');
 if(!body||Array.isArray(body)||Object.keys(body).some(k=>!['key','target'].includes(k))||typeof body.key!=='string'||!keyPattern.test(body.key))throw Error('Choose the current song again.');
 requireTarget(body.target,rooms());
 const current=musicLikeState(music);
 if(!current?.available||current.key!==body.key)throw Error('The song changed. Like the current song again.');
 const result=await music.transport.command('music_synergy/like_current',{player_id:music.playerId,expected_key:body.key});
 if(result?.accepted!==true)throw Error('Like was not accepted. Check the current song and linked music accounts.');
 return {accepted:true,key:body.key,state:result.state};
}
export function installMusicLikes(app,{music,security,validDeviceRequest,assertAvailable,requireTarget,rooms}){
 app.post('/api/music/like',async(q,r)=>{
  r.set('Cache-Control','no-store');
  if(!validDeviceRequest(q))return r.status(403).json({error:'Reload TuneBox before liking a song.'});
  try{
   security.requireAdmin(q);assertAvailable();
   return r.json(await likeCurrent(q.body,{music,requireTarget,rooms}));
  }catch(e){return r.status(e.status||409).json({error:e.message?.startsWith('Music Assistant')?'Music Assistant could not confirm the like. Check its current state.':String(e.message).slice(0,180)});}
 });
}
