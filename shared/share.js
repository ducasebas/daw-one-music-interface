/** 3.19: share the current song (or the owner's playlist) as a Spotify link with a QR code. */
const spotifyId=/^[A-Za-z0-9]{22}$/;
export const shareDefaults=Object.freeze({message:'',playlistUrl:''});

/** A Spotify web link for a Music Assistant queue item, from its URI or provider mappings; null otherwise. */
export function spotifyTrackUrl(item){
 const media=item?.media_item||item||{};
 const uris=[media.uri,item?.uri].filter(v=>typeof v==='string');
 for(const uri of uris){const m=uri.match(/^spotify(?::\/\/|:)track[:/]([A-Za-z0-9]{22})$/);if(m)return 'https://open.spotify.com/track/'+m[1];}
 for(const map of Array.isArray(media.provider_mappings)?media.provider_mappings:[]){
  const domain=String(map?.provider_domain||map?.provider_instance||'');
  if(domain.startsWith('spotify')&&spotifyId.test(String(map?.item_id||'')))return 'https://open.spotify.com/track/'+map.item_id;
 }
 return null;
}

/** The link a guest scans: the Spotify track, or a Spotify search for songs from other sources. */
export function trackShareLink(track){
 if(typeof track?.spotifyUrl==='string'&&/^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]{22}$/.test(track.spotifyUrl))return {url:track.spotifyUrl,kind:'track'};
 const query=[track?.artist,track?.title].filter(v=>typeof v==='string'&&v.trim()).join(' ').trim().slice(0,120);
 return query?{url:'https://open.spotify.com/search/'+encodeURIComponent(query),kind:'search'}:null;
}

export function validPlaylistUrl(value){
 if(typeof value!=='string')return '';
 const m=value.trim().match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?playlist\/([A-Za-z0-9]{22})(?:[/?#].*)?$/);
 return m?'https://open.spotify.com/playlist/'+m[1]:'';
}

export function shareSettings(input){
 input=input&&typeof input==='object'?input:{};
 const message=typeof input.message==='string'?input.message.replace(/[\x00-\x1f\x7f]/g,' ').slice(0,160):'';
 return {message,playlistUrl:validPlaylistUrl(input.playlistUrl)};
}
