import {scheduleReboot} from './post-update.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {maintainSoftware,recordMaintenance,maintenanceFailure} from './maintenance.mjs';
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
 try{run('/usr/bin/env',['TUNEBOX_APPLIANCE_LOCKED=1','TUNEBOX_APPLIANCE_OTA=1','/bin/bash',path,'--apply']);}
 catch{const state=recordMaintenance('failed','failed',{...options,run,release:manifest.release});throw Error(maintenanceFailure(state));}
 return true;
}
