import {spawn} from 'node:child_process';
import {existsSync,rmSync} from 'node:fs';
import {atomicJson,readJson} from './io.mjs';
import {publishSoftware} from './source-software.mjs';
const base='/var/lib/daw-one-manager',request=readJson(base+'/source-request.json',{}),kind=request.kind;
const phase=(value,error)=>publishSoftware({kind,phase:value,pid:process.pid,...(error?{error}:{})});
const run=(command,args)=>new Promise((resolve,reject)=>{const p=spawn(command,args,{stdio:'inherit',env:{...process.env,DEBIAN_FRONTEND:'noninteractive'}});p.once('error',()=>reject(Error('Software installer process failed.')));p.once('exit',code=>code===0?resolve():reject(Error('Software installation failed. Check the system software log and retry.')));});
try{
 if(!['music-assistant','spotify'].includes(kind))throw Error('Unknown software request.');
 const missing=kind==='spotify'?!existsSync('/usr/bin/pulseaudio'):!existsSync('/usr/bin/docker')||!existsSync('/usr/bin/docker-compose');
 if(missing){phase('packages');await run('/usr/bin/apt-get',['update']);await run('/usr/bin/apt-get',['install','-y','--no-install-recommends',...(kind==='spotify'?['pulseaudio']:['docker.io','docker-compose'])]);}
 if(kind==='music-assistant'&&!existsSync('/usr/bin/docker'))await run('/usr/bin/apt-get',['install','-y','--no-install-recommends','docker-cli']);
 if(kind==='spotify'){
  phase('importing');await run('/usr/bin/python3',['/usr/local/lib/daw-one-control/deploy/sources/import-soloist.py',base+'/spotify.tar.gz',request.sha256]);
 }else{
  phase('container');await run('/usr/bin/systemctl',['start','docker.service']);
  await run('/bin/bash',['/usr/local/lib/daw-one-control/deploy/music-assistant-local.sh','--install','pi4']);
 }
 phase('ready');
}catch(error){phase('failed',error.message);process.exitCode=1;}
finally{rmSync(base+'/source-request.json',{force:true});rmSync(base+'/spotify.tar.gz',{force:true});}
