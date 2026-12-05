import {existsSync,rmSync,chmodSync,openSync,readSync,closeSync,constants,readdirSync,lstatSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {atomicJson,readJson} from './io.mjs';
import {softwareStatus,queueSoftware} from './source-software.mjs';
const players=['tunebox-player.service','squeezelite.service'];
export function spotifyController({run,volume,hardwareIdle,read=readJson,write=atomicJson,exists=existsSync,remove=p=>rmSync(p,{force:true}),base='/var/lib/daw-one-manager',runtime='/run/daw-one-spotify',config='/etc/daw-one-spotify/config.json',data='/var/lib/daw-one-spotify',queue=queueSoftware}={}){
 const session=()=>read(base+'/spotify-restore.json',null),service=(action,name)=>run('/usr/bin/systemctl',[action,name]);
 const publish=value=>write(runtime+'/source.json',value,0o640);
 return {
  active:()=>!!session(),
  async status(){const c=read(config,{}),s=read(runtime+'/source.json',{}),setup={supported:exists('/etc/systemd/system/daw-one-spotify.service'),installed:exists('/usr/local/lib/daw-one-spotify/soloist'),configured:typeof c.apiKey==='string'&&c.apiKey.length>=16,preferred:exists(config+'.selected'),name:c.name||'TuneBox'};if(exists(runtime)&&JSON.stringify(read(runtime+'/setup.json',{}))!==JSON.stringify(setup))write(runtime+'/setup.json',setup,0o640);return {...setup,active:!!session(),phase:s.phase||'off',software:softwareStatus()};},
  async configure(args){if(session())throw Error('Switch away from Spotify before changing its setup.');write(config,{schema:1,name:args.name.trim(),apiKey:args.apiKey},0o640);await run('/usr/bin/chown',['root:dawspotify',config]);chmodSync(config,0o640);return this.status();},
  async import(args){if(session())throw Error('Switch away from Spotify before replacing its software.');return queue('spotify',{run,sha256:args.sha256});},
  async start({boot=false}={}){
   const status=await this.status();if(!status.supported||!status.installed||!status.configured)throw Error('Finish Spotify Connect setup first.');
   if(session())throw Error('Spotify is already selected or needs restoration.');
   const level=await volume.get();if(!level.supported)throw Error('Verify the local amplifier volume before selecting Spotify.');
   await volume.set({value:0});
   const preferred=read(config+'.selected',{}),prior=preferred.units??[];
   if(!Array.isArray(prior)||prior.some(u=>!players.includes(u)))throw Error('Spotify restoration needs administrator attention.');
   const saved={schema:1,sessionId:randomUUID(),units:[...new Set(prior)]},active=[];
   for(const unit of players){if((await service('is-active',unit).catch(()=>'')).trim()==='active'){active.push(unit);if(!saved.units.includes(unit))saved.units.push(unit);}else if((await service('is-enabled',unit).catch(()=>'')).trim()==='enabled'&&!saved.units.includes(unit))saved.units.push(unit);}
   write(base+'/spotify-restore.json',saved);publish({active:true,sessionId:saved.sessionId,phase:'starting'});
   write(config+'.selected',{selected:true,units:saved.units});
   try{
    for(const unit of active)await service('stop',unit);
    if(!hardwareIdle())throw Error('The local audio output remains busy.');
    remove(data+'/ws.port');remove(data+'/ws.addr');
    await service('start','daw-one-spotify-audio.service');
    await service('start','daw-one-spotify.service');
    let port=0;for(let i=0;i<60;i++){let fd;try{fd=openSync(data+'/ws.port',constants.O_RDONLY|constants.O_NOFOLLOW);const b=Buffer.alloc(16),n=readSync(fd,b,0,16,0),text=b.subarray(0,n).toString();port=/^\d{2,5}\n?$/.test(text)?Number(text):0;}catch{}finally{if(fd!==undefined)closeSync(fd);}if(Number.isInteger(port)&&port>=1024&&port<=65535)break;port=0;await new Promise(r=>setTimeout(r,200));}
    if(!port)throw Error('Spotify API did not start');
    publish({active:true,sessionId:saved.sessionId,phase:'waiting-for-phone',port});return this.status();
   }catch{publish({active:true,sessionId:saved.sessionId,phase:'recovery-required'});await this.stop({restartPlayers:!boot}).catch(()=>{});throw Error('Spotify could not start. Check its installed build; expired builds need replacing. Local volume remains at zero.');}
  },
  async stop({restartPlayers=true,preserveSelection=false}={}){
   const preferred=read(config+'.selected',{}),saved=session()||(preferred.units?{schema:1,units:preferred.units}:null);await volume.set({value:0});
   await service('stop','daw-one-spotify.service');await service('stop','daw-one-spotify-audio.service');
   if(!preserveSelection)remove(config+'.selected');
   if(saved){if(saved.schema!==1||!Array.isArray(saved.units)||saved.units.some(u=>!players.includes(u)))throw Error('Spotify restoration needs administrator attention.');if(restartPlayers)for(const unit of saved.units)await service('start',unit);remove(base+'/spotify-restore.json');}
   publish({active:false,preferred:preserveSelection,phase:'off'});return {active:false};
  },
  async clearSetup(){
   if(session())throw Error('Stop the selected Spotify input before erasing setup.');
   if(exists('/etc/systemd/system/daw-one-spotify.service')){await service('stop','daw-one-spotify.service');await service('stop','daw-one-spotify-audio.service');}
   remove(config);remove(config+'.selected');
   if(exists(data)){if(lstatSync(data).isSymbolicLink())throw Error('Unexpected Spotify data directory.');for(const name of readdirSync(data))rmSync(data+'/'+name,{recursive:true,force:true});}
   publish({active:false,preferred:false,phase:'off'});return this.status();
  },
 };
}
