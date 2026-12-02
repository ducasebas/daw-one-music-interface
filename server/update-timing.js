import {uptime} from 'node:os';
import {readFileSync} from 'node:fs';
export function updateElapsed(value,{nowUptime=uptime(),currentBoot}={}){
 const timing=value?.timing;if(!timing)return {};
 try{currentBoot??=readFileSync('/proc/sys/kernel/random/boot_id','utf8').trim();}catch{return {};}
 if(timing.bootId!==currentBoot||![timing.startedUptime,timing.phaseUptime,timing.reportedUptime].every(n=>Number.isFinite(n)&&n>=0&&n<=nowUptime)||timing.phaseUptime<timing.startedUptime||timing.reportedUptime<timing.phaseUptime)return {};
 const active=['downloading','verifying','preparing','installing','restarting','checking-health','rolling-back'].includes(value.status),end=active?nowUptime:timing.reportedUptime;
 return {elapsedMs:Math.round((end-timing.startedUptime)*1000),phaseElapsedMs:Math.round((end-timing.phaseUptime)*1000)};
}
