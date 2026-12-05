import {existsSync} from 'node:fs';
import {createConnection} from 'node:net';
import {execFileSync} from 'node:child_process';
// Use the running manager's single volume lane; never create a second ALSA controller.
async function request(command,args){return new Promise((resolve,reject)=>{const socket=createConnection('/run/daw-one-manager/control.sock');let raw='';socket.setTimeout(25000,()=>socket.destroy(Error('Source recovery timed out')));socket.on('connect',()=>socket.write(JSON.stringify({command,args})+'\n'));socket.on('error',reject);socket.on('data',chunk=>{raw+=chunk;if(raw.length>32768)return socket.destroy(Error('Invalid source recovery response'));if(!raw.includes('\n'))return;socket.end();try{const result=JSON.parse(raw.split('\n')[0]);result.ok?resolve(result.result):reject(Error('Source recovery failed'));}catch(e){reject(e);}});});}
const selected=existsSync('/etc/daw-one-spotify/config.json.selected');
if(existsSync('/var/lib/daw-one-manager/player-server-pending.json'))execFileSync('/usr/bin/python3',['/usr/local/lib/daw-one-control/deploy/sources/music-player.py','--recover'],{timeout:10000,stdio:'ignore'});
if(existsSync('/var/lib/daw-one-manager/spotify-restore.json'))await request('spotify-stop',{confirmed:true,preserve:selected,boot:true});
if(selected)await request('spotify-start',{confirmed:true,boot:true});
