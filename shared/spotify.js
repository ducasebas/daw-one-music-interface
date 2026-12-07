export const spotifyCommands=['spotify-status','spotify-configure','spotify-import','spotify-start','spotify-stop'];
export const spotifyGuide='https://developer.spotify.com/documentation/soloist';
export const spotifyDownloads=spotifyGuide+'/reference/downloads-and-updates';
export function spotifyRequest(command,args={}){
 const allowed=command==='spotify-configure'?['name','apiKey','confirmed']:command==='spotify-status'?[]:command==='spotify-import'?['sha256','confirmed']:command==='spotify-start'?['confirmed','boot']:['confirmed','preserve','boot'];
 if(Object.keys(args).some(k=>!allowed.includes(k)))throw Error('Unexpected Spotify setup option');
 if(command!=='spotify-status'&&args.confirmed!==true)throw Error('Confirm the Spotify setup or source change');
 if(command==='spotify-import'&&!/^[a-f0-9]{64}$/.test(args.sha256||''))throw Error('Upload the official Spotify archive first.');
 for(const key of ['boot','preserve'])if(args[key]!==undefined&&typeof args[key]!=='boolean')throw Error('Invalid Spotify source option');
 if(command==='spotify-configure'){
  if(typeof args.name!=='string'||!args.name.trim()||args.name.length>60||/[\x00-\x1f\x7f]/.test(args.name))throw Error('Choose a Spotify device name');
  if(typeof args.apiKey!=='string'||!/^[-A-Za-z0-9._~+/=]{16,2048}$/.test(args.apiKey))throw Error('Enter your own Spotify Soloist API key');
 }
 return args;
}
const clean=v=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f]/g,'').slice(0,240):'';
export function spotifyTrack(entity={}){
 entity=entity&&typeof entity==='object'?entity:{};
 const d=entity.decorations||{},parent=d.parent?.entity?.decorations;
 const images=d.visual_identity?.cover||parent?.visual_identity?.cover||[];
 const image=(Array.isArray(images)?images:[]).find(i=>typeof i?.url==='string'&&/^https:\/\/(?:i\.scdn\.co|image-cdn-ak\.spotifycdn\.com)\//.test(i.url));
 return {id:clean(entity.uri)||'spotify-idle',title:clean(d.identity?.name)||'Spotify Connect',artist:(Array.isArray(d.creators)?d.creators:[]).slice(0,5).map(c=>clean((c?.entity||c)?.decorations?.identity?.name)).filter(Boolean).join(', '),album:clean(parent?.identity?.name),duration:Number.isFinite(d.playback?.duration_ms)?Math.max(0,d.playback.duration_ms/1000):null,artwork:image?.url||null};
}
export function spotifyPlayback(state={},online=false){
 const track=spotifyTrack(state.item),actions=state.available_actions||{};
 const map={play:'play',pause:'pause',skip_next:'next',skip_prev:'previous',seek:'seek'};
 const capabilities=Object.entries(map).filter(([a])=>Object.hasOwn(actions,a)).map(([,c])=>c);
 const upcoming=(Array.isArray(state.upcoming)?state.upcoming:[]).slice(0,80).map((e,i)=>({...spotifyTrack(e?.item),id:(clean(e?.uid)||'spotify-upcoming')+'#'+i}));
 return {connected:online,playing:state.is_active!==false&&state.status==='playing',buffering:state.is_active!==false&&state.status==='buffering',position:Math.max(0,Number(state.position?.position_ms)||0)/1000,observedAt:Number(state.position?.timestamp_ms)||Date.now(),index:0,queue:[track,...upcoming],upcoming:upcoming.length,playerId:'spotify-local',playerName:'Spotify Connect',capabilities};
}
