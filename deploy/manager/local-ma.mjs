import {existsSync,readFileSync} from 'node:fs';
import {assessHost} from '../host-capacity.js';
import {atomicJson,readJson} from './io.mjs';
import {softwareStatus,queueSoftware} from './source-software.mjs';
const base='/var/lib/daw-one-manager/local-ma.json';
export function localMaController({run,assess=assessHost}={}){
 const target=()=>{try{return readFileSync('/opt/daw-one/deployment-target','utf8').trim();}catch{return 'unknown';}};
 const status=async()=>{const capacity=assess(target());const docker=await run('/usr/bin/docker',['compose','version']).then(()=>true,()=>false);const running=(await run('/usr/bin/docker',['inspect','--format','{{.State.Running}}','daw-one-music-assistant']).catch(()=>'')).trim()==='true';let reachable=false;if(running)try{const response=await fetch('http://127.0.0.1:8095/',{signal:AbortSignal.timeout(1000)});reachable=response.ok;await response.body?.cancel();}catch{}const software=softwareStatus(),legacy=readJson(base,{}),job=software.kind==='music-assistant'?software:legacy,serverRunning=running&&reachable;return {capacity,dockerAvailable:docker,serverRunning,installing:software.kind==='music-assistant'&&software.busy,job:serverRunning?{...job,phase:'ready'}:job.phase==='ready'?{...job,phase:'stopped'}:job,url:'http://127.0.0.1:8095',supported:true};};
 return {status,async install(){const value=await status();if(value.serverRunning)return {ready:true};if(!value.capacity.eligible)throw Error('Insufficient measured capacity for local Music Assistant');if(value.installing)throw Error('Local Music Assistant installation is already running');if(existsSync('/etc/daw-one/music-assistant.compose.yml')&&readFileSync('/etc/daw-one/music-assistant.compose.yml','utf8')!==readFileSync('/usr/local/lib/daw-one-control/deploy/music-assistant.compose.yml','utf8'))throw Error('An existing local server configuration stays unchanged. Connect to it instead.');return queueSoftware('music-assistant',{run});}};
}
