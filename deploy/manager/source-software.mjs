import {existsSync,openSync,closeSync,constants,fstatSync,createReadStream,createWriteStream,rmSync,renameSync,readFileSync} from 'node:fs';
import {uptime} from 'node:os';
import {pipeline} from 'node:stream/promises';
import {createHash} from 'node:crypto';
import {Transform} from 'node:stream';
import {atomicJson,readJson} from './io.mjs';
export const softwareStamp=()=>({bootId:readFileSync('/proc/sys/kernel/random/boot_id','utf8').trim(),uptime:uptime()});
export function softwareStatus(read=readJson){const s=read('/var/lib/daw-one-manager/source-software.json',read('/run/daw-one-spotify/software.json',{})),busy=['queued','packages','container','importing','starting'].includes(s.phase),stamp=softwareStamp();let dead=false;if(Number.isInteger(s.pid)&&s.pid>0)try{process.kill(s.pid,0);}catch(e){dead=e.code==='ESRCH';}const interrupted=busy&&(dead||s.bootId!==stamp.bootId||!Number.isFinite(s.uptime)||stamp.uptime-s.uptime>21*60||s.phase==='queued'&&stamp.uptime-s.uptime>35);return {kind:s.kind||null,phase:interrupted?'interrupted':s.phase||'idle',busy:busy&&!interrupted,error:interrupted?'Software setup was interrupted. You can retry it.':s.error||null};}
export function publishSoftware(value,base='/var/lib/daw-one-manager'){const state={...value,...softwareStamp()};atomicJson(base+'/source-software.json',state);atomicJson('/run/daw-one-spotify/software.json',state,0o640);}
export async function queueSoftware(kind,{run,sha256,base='/var/lib/daw-one-manager',upload='/run/daw-one-source-upload/spotify.tar.gz'}={}){
 if(!['music-assistant','spotify'].includes(kind))throw Error('Unsupported software choice');
 if(softwareStatus().busy)throw Error('Software setup is already running.');
 if(existsSync(base+'/source-request.json')){if(softwareStatus().phase!=='interrupted')throw Error('A previous software request needs recovery before trying again.');rmSync(base+'/source-request.json');}
 if(kind==='spotify'){
  if(!/^[a-f0-9]{64}$/.test(sha256||''))throw Error('Upload the official Spotify archive first.');
  const fd=openSync(upload,constants.O_RDONLY|constants.O_NOFOLLOW);
  try{
   const stat=fstatSync(fd);if(!stat.isFile()||stat.size<128||stat.size>64*1024*1024)throw Error('Invalid Spotify archive size.');
   const hash=createHash('sha256');let bytes=0;
   await pipeline(createReadStream('',{fd,autoClose:false}),new Transform({transform(chunk,_,done){bytes+=chunk.length;if(bytes>64*1024*1024)return done(Error('Spotify archive is too large.'));hash.update(chunk);done(null,chunk);}}),createWriteStream(base+'/spotify.tar.gz.tmp',{flags:'wx',mode:0o600}));
   if(hash.digest('hex')!==sha256)throw Error('Spotify upload changed. Upload the archive again.');
   renameSync(base+'/spotify.tar.gz.tmp',base+'/spotify.tar.gz');
  }finally{closeSync(fd);rmSync(base+'/spotify.tar.gz.tmp',{force:true});}
 }
 atomicJson(base+'/source-request.json',{kind,sha256:sha256||null});
 publishSoftware({kind,phase:'queued'},base);
 try{await run('/usr/bin/systemctl',['start','--no-block','daw-one-source-software.service']);}
 catch{rmSync(base+'/source-request.json',{force:true});publishSoftware({kind,phase:'failed',error:'The software installer could not start. Install the current device services first.'},base);throw Error('The software installer could not start.');}
 return {queued:true};
}
