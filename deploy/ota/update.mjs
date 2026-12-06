import {readFileSync,writeFileSync,mkdirSync,existsSync,renameSync,symlinkSync,realpathSync,rmSync,copyFileSync,readdirSync,statfsSync,lstatSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {uptime} from 'node:os';
import {repository,verifyArchive,canUpdate,canInstallManually,localOutputIdle,activate,restorePrevious,prunableSlots} from './policy.mjs';
import {updateSettings,installationDecision} from './settings.mjs';
import {verifyTree,repairRuntime,kioskGpuText,prepareSlotRuntime,calmCpu,calmWrites} from './verify-tree.mjs';
import {prepareRuntime,writeDeployment,checkRuntime} from './prepare-runtime.mjs';
import {localHttp} from './local-http.mjs';
import {selectRelease,releaseIsCurrent} from './releases.mjs';
import {maintainAppliance} from './appliance.mjs';
import {maintenanceState,interruptedMaintenance,maintenanceFailure} from './maintenance.mjs';
/** 3.24: install in steps: CPU cap during the install and a pause between heavy steps. */
const stepCpuKhz=900000,stepPauseMs=3000,settle=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const base='/var/lib/daw-one-updater',slots='/opt/daw-one-releases',app='/opt/daw-one';
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:'pipe',timeout:180000});
const json=(path,fallback={})=>{try{return JSON.parse(readFileSync(path,'utf8'));}catch{return fallback;}};
const atomic=(path,value)=>{writeFileSync(path+'.tmp',JSON.stringify(value)+'\n',{mode:0o600});renameSync(path+'.tmp',path);};
const configPath='/etc/daw-one-updater/config.json';
function kioskGpu(path){try{if(!existsSync(path))return;const text=readFileSync(path,'utf8'),next=kioskGpuText(text);if(next!==text)writeFileSync(path,next,{mode:0o755});}catch{}}
let config=json(configPath),channel=config.channel||null,current=json(base+'/installed.json'),available=null,kiosk=false,lastPhase='startup';
// Real install durations from this device: the GUI shows elapsed time and an estimate from the last installs, never a fixed guess.
const historyPath='/var/lib/daw-one-update-status/history.json';let startedAt=null;
const timingBoot=(()=>{try{return readFileSync('/proc/sys/kernel/random/boot_id','utf8').trim();}catch{return null;}})();
let startedUptime=null,phaseUptime=uptime();
const typicalSeconds=(()=>{try{const v=JSON.parse(readFileSync(historyPath,'utf8')).filter(n=>Number.isInteger(n)&&n>0&&n<7200).slice(-5).sort((a,b)=>a-b);return v.length?v[v.length>>1]:null;}catch{return null;}})();
function recordDuration(){if(startedUptime===null)return;try{let v=[];try{v=JSON.parse(readFileSync(historyPath,'utf8'));}catch{}v=[...(Array.isArray(v)?v:[]),Math.max(1,Math.round(uptime()-startedUptime))].slice(-5);atomic(historyPath,v);run('chmod',['644',historyPath]);}catch{}}
function report(status,extra={}){
 if(status!==lastPhase)phaseUptime=uptime();
 if(status!=='error')lastPhase=status;
 if(status==='downloading'&&!startedAt){startedAt=new Date().toISOString();startedUptime=uptime();phaseUptime=startedUptime;}
 const path='/var/lib/daw-one-update-status/status.json';
 const lastMaintenance=maintenanceState();
 const maintenance=lastMaintenance&&(['failed','interrupted'].includes(lastMaintenance.status)||lastMaintenance.release===available?.release&&['installing','restarting','checking-health','installed'].includes(status))?lastMaintenance:null;
 atomic(path,{status,channel,checkedAt:new Date().toISOString(),current:{release:current.release,commit:current.commit},available,percent:null,...(maintenance?{maintenance:{step:maintenance.step,status:maintenance.status,label:maintenance.label,failedStep:maintenance.failedStep}}:{}),...(startedAt?{startedAt,timing:{bootId:timingBoot,startedUptime,phaseUptime,reportedUptime:uptime()}}:{}),...(typicalSeconds?{typicalSeconds}:{}),...extra});run('chmod',['644',path]);
 console.log(JSON.stringify({component:'tunebox-update',status,commit:available?.commit||current.commit||null,percent:extra.percent??null,...(extra.error?{error:extra.error,failedPhase:extra.failedPhase}:{})}));
}
async function readableProgress(status){
 if(status!=='rolling-back'&&['downloading','verifying','preparing','installing','restarting','checking-health'].includes(lastPhase)&&status!==lastPhase){const left=900-(uptime()-phaseUptime)*1000;if(left>0)await new Promise(r=>setTimeout(r,left));}
 report(status);
}
async function download(url,max,onProgress){
 for(let redirects=0;redirects<5;redirects++){
  const u=new URL(url);
  if(u.protocol!=='https:'||!['api.github.com','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(u.hostname))throw Error('Untrusted download host');
  const response=await fetch(u,{redirect:'manual',headers:{'User-Agent':'TuneBox-OTA'},signal:AbortSignal.timeout(60000)});
  if([301,302,303,307,308].includes(response.status)){url=new URL(response.headers.get('location'),u).href;await response.body?.cancel();continue;}
  if(!response.ok)throw Error('Release download failed');
  let size=0,last=0;const chunks=[];
  for await(const chunk of response.body){size+=chunk.length;if(size>max)throw Error('Download too large');chunks.push(chunk);if(onProgress&&Date.now()-last>1000){last=Date.now();onProgress(size);}}
  onProgress?.(size);return Buffer.concat(chunks);
 }throw Error('Too many redirects');
}
async function local(path){
 const response=await localHttp(path);if(!response.ok)throw Error(`Backend GET ${path}: HTTP ${response.status}`);
 try{return JSON.parse(response.body.toString('utf8'));}catch{throw Error(`Backend GET ${path}: invalid JSON`);}
}
function slot(value){const target=value.startsWith(slots+'/')?value:slots+'/'+value;if(!new RegExp('^'+slots+'/(?:[a-f0-9]{40}|legacy-[0-9]+)$').test(target)||!existsSync(target)||lstatSync(target).isSymbolicLink())throw Error('Invalid release slot');return target;}
const host={
 current:async()=>realpathSync(app),
 journal:async value=>{try{kiosk=run('systemctl',['is-active','daw-one-kiosk.service']).toString().trim()==='active';}catch{kiosk=false;}atomic(base+'/pending.json',{...value,kiosk});},
 // Chromium stays alive: its independent update page is served by the manager.
 stop:async()=>run('systemctl',['stop','daw-one.service']),
 select:async value=>{const target=slot(value),tmp='/opt/.daw-one-'+randomUUID();symlinkSync(target,tmp);renameSync(tmp,app);},
 start:async()=>{run('systemctl',['start','daw-one.service']);if(kiosk)run('systemctl',['start','daw-one-kiosk.service']);},
 healthy:async manifest=>{
  for(let attempt=0;attempt<30;attempt++){
   try{
    const health=await local('/api/health');
    if(health.ok&&(!manifest||health.build.id===manifest.release&&health.deploymentCommit===manifest.commit)){
     const response=await localHttp('/');
     if(response.ok){const html=response.body.toString('utf8');const assets=[...html.matchAll(/(?:src|href)="(\/assets\/[a-zA-Z0-9_.-]+\.(?:js|css))"/g)].map(x=>x[1]);
      if(html.includes('<html')&&assets.some(a=>a.endsWith('.js'))){let ready=true;for(const path of assets){const asset=await localHttp(path,{maxBytes:8388608});if(!asset.ok)ready=false;}if(ready)return true;}
     }
    }
   }catch{}
   await new Promise(resolve=>setTimeout(resolve,1000));
  }return false;
 },
 commit:async manifest=>{current={sequence:manifest.sequence,commit:manifest.commit,release:manifest.release,previous:json(base+'/pending.json').previous};atomic(base+'/installed.json',current);},
 commitRollback:async(previous,target)=>{const metadata=json(target+'/deployment-ota.json'),health=await local('/api/health');current={...current,commit:metadata.commit||null,release:health.build?.id,previous};atomic(base+'/installed.json',current);config={...config,policy:{...updateSettings(config.policy),mode:'paused'}};atomic(configPath,config);},
 clearJournal:async()=>rmSync(base+'/pending.json',{force:true})
};
// Manual installs may proceed while Music Assistant is offline if the local output is silent.
let manualInstall=false;
const idleNow=async()=>{const state=await local('/api/state');return manualInstall?canInstallManually(state,localOutputIdle()):canUpdate(state);};
async function prepareDisplay(){await readableProgress('installing');await new Promise(resolve=>setTimeout(resolve,5000));if(!await idleNow())throw Error('Playback/state changed before activation; update deferred');}
// Never leave the screen waiting for ever: after 9 minutes the run stops with a clear error. If activation had
// started, the unit's ExecStopPost restores the previous version from pending.json straight away.
const watchdog=setTimeout(()=>{report('error',{error:'The update took too long and was stopped; the previous version is restored if needed',failedPhase:lastPhase});process.exit(1);},9*60000);watchdog.unref();
try{
 if(existsSync(base+'/pending.json')){
  const pending=json(base+'/pending.json');kiosk=pending.kiosk===true;report('rolling-back');await host.stop();await host.select(pending.previous);await host.start();if(!await host.healthy(null))throw Error('Recovery requires manual service repair');await host.clearJournal();report('rolled-back');process.exit(0);
 }
 if(process.argv.includes('--recover'))process.exit(0);
 // Files left empty by a power cut (node_modules, deployment-ota.json) stop the app from starting. Check the active
 // release at every run (5 min after boot, then every 15 min) and repair it, or start the previous intact release.
 try{
  const repair=repairRuntime({app,installedPath:base+'/installed.json',run:(cmd,args)=>execFileSync(cmd,args,{stdio:'pipe',timeout:300000}),prepare:prepareRuntime,log:value=>console.log(JSON.stringify({component:'tunebox-runtime-integrity',...value}))});
  if(['repaired','rolled-back'].includes(repair.status)){current=json(base+'/installed.json');try{run('systemctl',['reset-failed','daw-one.service']);}catch{}run('systemctl',['restart','daw-one.service']);process.exit(0);}
 }catch(error){console.log(JSON.stringify({component:'tunebox-runtime-integrity',status:'error',error:String(error.message).slice(0,160)}));}
 const interrupted=interruptedMaintenance();
 const request=json(base+'/request.json',{action:'auto'});rmSync(base+'/request.json',{force:true});
 if(interrupted&&(request.action==='device-maintenance'||request.action==='auto'&&config.applianceUpdates===true)){
  report('error',{error:maintenanceFailure(interrupted),failedPhase:'system-maintenance'});process.exit(0);
 }
 if(!['auto','check','install','rollback'].includes(request.action))throw Error('Invalid update action');
 manualInstall=request.action==='install';
 if(!['preview','stable'].includes(channel))throw Error('Invalid channel');
 const policy=updateSettings(config.policy);
 if(request.action==='rollback'){
  if(!current.previous||!canUpdate(await local('/api/state')))throw Error('Previous version unavailable or playback/state unsafe for rollback');
  slot(current.previous);await prepareDisplay();await restorePrevious(host,current.previous,report);report('rolled-back');process.exit(0);
 }
 if(request.action==='auto'&&policy.mode==='paused'){report('paused');process.exit(0);}
 report('checking');
 const releases=JSON.parse((await download('https://api.github.com/repos/'+repository+'/releases?per_page=30',1048576)).toString());
 const selection=await selectRelease(releases,{channel,key:readFileSync('/etc/daw-one-updater/public.pem'),download});
 if(!selection){report('no-release');process.exit(0);}
 const {url,manifest}=selection;
 if(releaseIsCurrent(selection,current)){
  const health=await local('/api/health');
  if(health.ok!==true||health.build?.id!==current.release||health.deploymentCommit!==current.commit)throw Error('Installed release identity or backend health cannot be confirmed; repair the current installation');
  report('up-to-date');process.exit(0);
 }
 available={release:manifest.release,commit:manifest.commit,notes:manifest.notes||'Verified TuneBox build',...(typeof manifest.label==='string'&&manifest.label.length<=80?{label:manifest.label}:{})};
 const needsIdle=request.action==='install'||request.action==='auto'&&policy.mode==='auto';
 const decision=installationDecision(policy,request.action,needsIdle?await idleNow():false);
 if(decision!=='install'){report(decision);process.exit(0);}
 const disk=statfsSync(slots);if(disk.bavail*disk.bsize<268435456)throw Error('At least 256 MiB free staging space required');
 // 3.19: gentle from the download on (the old card stopped right after it): small writeback and a CPU cap.
 // 3.24: in steps (owner, 2 December 2026: the Pi reset at the start of an install). A lower CPU cap, a pause after
 // each heavy step so the supply can settle, and the heavy steps at the lowest CPU and disk priority.
 const restoreWrites=calmWrites(),restoreCpu=calmCpu({limitKhz:stepCpuKhz});process.on('exit',restoreCpu);process.on('exit',restoreWrites);
 await settle(stepPauseMs);
 report('downloading',{percent:0});
 const bytes=await download(url+'tunebox-release.tar.gz',33554432,size=>report('downloading',{percent:Math.min(100,100*size/manifest.bytes),downloadedBytes:size,totalBytes:manifest.bytes}));
 await settle(stepPauseMs);
 report('verifying');verifyArchive(bytes,manifest);
 const dest=slots+'/'+manifest.commit;if(realpathSync(app)===dest)throw Error('Candidate is already active');{const previous=current.previous?.split('/').pop(),active=realpathSync(app).split('/').pop();
  // 3.19: slots left by interrupted attempts are removed first, so they cannot block this install.
  for(const name of readdirSync(slots))if(/^(?:[a-f0-9]{40}|legacy-[0-9]+)$/.test(name)&&name!==active&&name!==previous&&name!==manifest.commit&&lstatSync(slots+'/'+name).isDirectory()&&!lstatSync(slots+'/'+name).isSymbolicLink())rmSync(slots+'/'+name,{recursive:true});}
 if(readdirSync(slots).length>=8)throw Error('Release storage full; remove unused slots through SSH');if(existsSync(dest))rmSync(dest,{recursive:true});mkdirSync(dest,{mode:0o755});
 const archive=base+'/candidate.tar.gz';writeFileSync(archive,bytes,{mode:0o600});run('nice',['-n','19','ionice','-c','3','python3',new URL('./safe-extract.py',import.meta.url).pathname,archive,dest]);rmSync(archive,{force:true});verifyTree(dest,manifest.release);
 await settle(stepPauseMs);
 report('preparing');prepareSlotRuntime({activeSlot:realpathSync(app),dest,run,prepare:prepareRuntime,log:value=>console.log(JSON.stringify({component:'tunebox-update',...value}))});verifyTree(dest,manifest.release);
 for(const file of ['kiosk.sh','set-display-mode.sh','health.sh','deployment-target','panel-profile','read-sensors.py'])if(existsSync(app+'/'+file))copyFileSync(app+'/'+file,dest+'/'+file);
 kioskGpu(dest+'/kiosk.sh');
 for(const file of ['kiosk.sh','set-display-mode.sh','health.sh'])if(existsSync(dest+'/'+file))run('chmod',['755',dest+'/'+file]);
 writeDeployment(dest,manifest.commit);checkRuntime(dest,run,manifest.commit);
 // Flush node_modules, the helper copies and deployment-ota.json to the card before activation: after a power cut
 // ext4 can otherwise leave these freshly written files empty (owner's Pi, 28 November 2026).
 run('sync',[]);
 await settle(stepPauseMs);
 const latestPolicy=updateSettings(json(configPath).policy);const finalDecision=installationDecision(latestPolicy,request.action,await idleNow());
 if(finalDecision!=='install'){report(finalDecision);process.exit(0);}
 await prepareDisplay();
 if(realpathSync(app)===app){const old=slots+'/legacy-'+Date.now();atomic(base+'/pending.json',{previous:old,candidate:manifest.commit,kiosk:false});renameSync(app,old);symlinkSync(old,app);}
 const applianceChanged=maintainAppliance(dest,run,config.applianceUpdates===true,{manual:manualInstall});
 // 3.26: system maintenance rewrites kiosk.sh from the release; apply the GPU choice again afterwards.
 kioskGpu(dest+'/kiosk.sh');
 await activate(host,manifest,report);
 if(applianceChanged&&kiosk)run('systemctl',['restart','daw-one-kiosk.service']);
 run('sync',[]);restoreCpu();restoreWrites();recordDuration();report('installed');
 const previous=current.previous?.split('/').pop();const entries=readdirSync(slots).filter(name=>lstatSync(slots+'/'+name).isDirectory()&&!lstatSync(slots+'/'+name).isSymbolicLink()).map(name=>({name,modified:lstatSync(slots+'/'+name).mtimeMs}));
 // 3.17.6: keep only the running release and the one to roll back to; older spares only filled the small card.
 const spares=new Set(prunableSlots(entries,manifest.commit,previous));for(const e of entries)if(/^(?:[a-f0-9]{40}|legacy-[0-9]+)$/.test(e.name)&&e.name!==manifest.commit&&e.name!==previous)spares.add(e.name);
 for(const name of spares)rmSync(slots+'/'+name,{recursive:true});
}catch(error){const code=error.cause?.code||error.code;const detail=String(error.message)+(typeof code==='string'&&!String(error.message).includes(code)?` (${code})`:'');report('error',{error:detail.slice(0,180),failedPhase:lastPhase});process.exitCode=1;}
