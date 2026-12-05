import {randomBytes,timingSafeEqual} from 'node:crypto';
/** A physical-display-issued capability, restricted to Spotify setup and expiring in 15 minutes. */
export class SourcePhoneSetup{
 constructor({now=()=>performance.now()}={}){this.now=now;this.key=null;this.expires=0;}
 issue(base){this.key=randomBytes(32).toString('hex');this.expires=this.now()+15*60*1000;return {url:base+'/spotify-setup.html#'+this.key,expiresInSeconds:900};}
 active(){return !!this.key&&this.now()<this.expires;}
 accepts(key){return this.active()&&typeof key==='string'&&/^[a-f0-9]{64}$/.test(key)&&timingSafeEqual(Buffer.from(key),Buffer.from(this.key));}
 clear(){this.key=null;this.expires=0;}
}
