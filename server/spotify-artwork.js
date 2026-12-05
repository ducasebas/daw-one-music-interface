import {createHash} from 'node:crypto';
import {ArtworkCache} from './artwork.js';
/** Registry populated from Soloist metadata only; never an arbitrary URL proxy. */
export class SpotifyArtwork extends ArtworkCache{
 constructor(fetcher=fetch){super({},fetcher);this.urls=new Map();}
 register(value){
  if(typeof value!=='string'||value.length>2048)return null;
  let url;try{url=new URL(value);}catch{return null;}
  if(url.protocol!=='https:'||!['i.scdn.co','image-cdn-ak.spotifycdn.com'].includes(url.hostname)||url.port||url.username||url.password||url.hash)return null;
  const id=createHash('sha256').update(url.href).digest('hex');this.urls.delete(id);this.urls.set(id,url.href);while(this.urls.size>96)this.urls.delete(this.urls.keys().next().value);
  return '/api/artwork/'+id;
 }
 has(id){return this.urls.has(id);}
 async get(id){
  if(!this.urls.has(id))throw Error('Unknown Spotify artwork');
  const cached=this.cache.get(id);if(cached&&Date.now()-cached.at<300000)return cached;
  if(this.inflight.has(id))return this.inflight.get(id);if(this.inflight.size>=2)throw Error('Artwork busy');
  const task=this.download(this.urls.get(id)).then(result=>{this.cache.delete(id);this.cache.set(id,result);while(this.cache.size>8)this.cache.delete(this.cache.keys().next().value);return result;}).finally(()=>this.inflight.delete(id));
  this.inflight.set(id,task);return task;
 }
}
