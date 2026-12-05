import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
const c=JSON.parse(readFileSync('/etc/daw-one-spotify/config.json','utf8'));
if(typeof c.apiKey!=='string'||typeof c.name!=='string')throw Error('Spotify setup is incomplete');
// Never print the API key, arguments, or third-party diagnostic text into public logs.
const child=spawn('/usr/local/lib/daw-one-spotify/soloist',['--device-name',c.name,'--api-key',c.apiKey,'--data-dir','/var/lib/daw-one-spotify','--cache-dir','/var/cache/daw-one-spotify','--cache-size','100','--initial-volume','100','--ws','127.0.0.1:0'],{stdio:['ignore','ignore','ignore']});
child.once('error',()=>{console.error('Spotify executable could not start.');process.exitCode=1;});
child.once('exit',code=>{console.log(code===10?'Spotify build expired. Download a new build from Spotify.':'Spotify stopped.');process.exitCode=code||0;});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
