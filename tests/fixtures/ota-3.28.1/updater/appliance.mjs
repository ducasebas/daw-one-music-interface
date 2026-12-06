import {scheduleReboot} from './post-update.mjs';
import {existsSync,readFileSync,writeFileSync,chmodSync,renameSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {maintainSoftware,recordMaintenance,maintenanceFailure,maintenancePaths} from './maintenance.mjs';
/** Preserve bounded subprocess stderr for root diagnostics; never echo arguments or private output into public progress. */
function saveFailure(error,paths){
 const path=join(dirname(paths?.state||maintenancePaths.state),'maintenance-error.log'),tmp=path+'.tmp';
 const stderr=typeof error?.stderr==='string'||Buffer.isBuffer(error?.stderr)?String(error.stderr).slice(-16384):'';
 try{writeFileSync(tmp,JSON.stringify({schema:1,observedAt:new Date().toISOString(),exitCode:Number.isInteger(error?.status)?error.status:null,stderr})+'\n',{mode:0o600});chmodSync(tmp,0o600);renameSync(tmp,path);}catch{}
}
export function maintainAppliance(candidate,run,enabled,options={}){
 if(!enabled)return false;
 const path=candidate+'/deploy/update-appliance.sh';
 if(!existsSync(path))throw Error('Signed candidate is missing appliance maintenance');
 const manifest=JSON.parse(readFileSync(candidate+'/release-manifest.json','utf8'));
 if(!manifest.files.some(f=>f.path==='deploy/update-appliance.sh'))throw Error('Appliance maintenance is outside the signed inventory');
 const software=maintainSoftware(candidate,run,options);
 if(software!==null){
  // Only a real tool refresh asks for the screen-confirmed restart; unchanged components need none. Scheduling it
  // is never a reason to abandon the verified install: a failure only leaves the restart to the owner.
  if(software===true)try{(options.schedule||scheduleReboot)(candidate,run);}catch(error){try{run('/usr/bin/logger',['-t','tunebox-maintenance','--','restart not scheduled: '+String(error.message).slice(0,120)]);}catch{}}
  return software;
 }
 try{run('/usr/bin/env',['TUNEBOX_APPLIANCE_LOCKED=1','TUNEBOX_APPLIANCE_OTA=1','TUNEBOX_APPLIANCE_MANUAL='+(options.manual===true?'1':'0'),'/bin/bash',path,'--apply']);}
 catch(error){saveFailure(error,options.paths);const state=recordMaintenance('failed','failed',{...options,run,release:manifest.release});throw Error(maintenanceFailure(state));}
 return true;
}
