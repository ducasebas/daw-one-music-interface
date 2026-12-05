import {existsSync,rmSync} from 'node:fs';
import {uptime} from 'node:os';
import {randomUUID} from 'node:crypto';
import {atomicJson,readJson} from './io.mjs';
import {dspController,blockingFaults} from './dsp.mjs';
import {bluetoothGainChanges} from '../../shared/bluetooth.js';
const units=['tunebox-player.service','squeezelite.service'];
/** 3.26: say which part failed, in words a user can act on. */
export const startFailure=Object.freeze({amplifier:'Bluetooth could not start: the amplifier did not accept the safe start volume.',player:'Bluetooth could not start: the music player on this TuneBox did not stop.',radio:'Bluetooth could not start: the Bluetooth radio is switched off.',adapter:'Bluetooth could not start: the Bluetooth radio did not switch on. Restart TuneBox and try again.',audio:'Bluetooth could not start: the audio receiver did not start. Restart TuneBox and try again.'});
export const mediaActions=Object.freeze(['play','pause','next','previous']);
export function bluetoothController({run,directory='/run/daw-one-bluetooth',journal='/var/lib/daw-one-manager/bluetooth-restore.json',configuration='/etc/daw-one/bluetooth.json',dsp=dspController({run}),write=atomicJson,read=readJson,remove=path=>rmSync(path,{force:true}),exists=existsSync,hardwareIdle=()=>true}={}){
 const source=v=>write(directory+'/source.json',v,0o640);
 const service=(action,name)=>run('/usr/bin/systemctl',[action,name]);
 const rfkill=(...args)=>run('/usr/sbin/rfkill',args);
 const adapter=(action,...args)=>run('/usr/bin/python3',['/usr/local/lib/daw-one-control/deploy/bluetooth/control.py',action,...args]);
 const session=()=>read(journal,null);
 async function closePairing(){remove(directory+'/window.json');remove(directory+'/decision.json');await adapter('close').catch(()=>{});}
 return {
  active:()=>!!session(),
  async start(limit,{fixedOutput=false}={}){
   const config=read(configuration,{});if(!config.verified||config.output!=='plughw:CARD=LouderRaspberry,DEV=0')throw Error('Install and verify the local Bluetooth receiver first');
   if(session())throw Error('Bluetooth is active or needs restoration; switch back to Music Assistant first');
   const current=await dsp.get(),controls=current.controls;if(!current.supported||blockingFaults(current.faults).length)throw Error('Resolve amplifier faults first');
   const initial=fixedOutput?100:0;
   const safe=bluetoothGainChanges(controls,controls,initial,limit),saved={schema:1,sessionId:randomUUID(),units:[],controls:controls.filter(c=>/^Channel (Left|Right) Gain$/.test(c.name)),volume:initial,limit,fixedOutput};
   for(const unit of units)if((await service('is-active',unit).catch(()=>'')).trim()==='active')saved.units.push(unit);
   write(journal,saved);source({active:true,sessionId:saved.sessionId,phase:'starting',volume:initial,limit});
   let step='amplifier';
   try{
    await dsp.set(safe);step='player';for(const unit of saved.units)await service('stop',unit);if(!hardwareIdle())throw Error('Local audio output remains busy');
    // 3.26: Raspberry Pi OS keeps the radio soft-blocked until something unblocks it (owner's Pi, 2 December 2026).
    step='radio';await rfkill('unblock','bluetooth').catch(()=>{});
    step='adapter';await service('start','daw-one-bluetooth-agent.service');await adapter('ready');
    step='audio';await service('start','daw-one-bluealsa.service');await service('start','daw-one-bluetooth-audio.service');
    source({active:true,sessionId:saved.sessionId,phase:'active',volume:initial,limit});return {active:true,volume:initial};
   }catch{source({active:true,phase:'recovery-required',volume:0,limit});await this.stop().catch(()=>{});throw Error(startFailure[step]);}
  },
  async stop({restartPlayers=true}={}){
   const saved=session();await closePairing();
   await service('stop','daw-one-bluetooth-audio.service');await adapter('disconnect-all').catch(()=>{});
   await service('stop','daw-one-bluealsa.service');await service('stop','daw-one-bluetooth-agent.service');
   if(saved){
    if(saved.schema!==1||!Array.isArray(saved.units)||saved.units.some(u=>!units.includes(u)))throw Error('Bluetooth restore needs administrator attention');
    const current=await dsp.get();bluetoothGainChanges(current.controls,saved.controls,0,saved.limit);
    try{await dsp.set(saved.controls.map(({id,value})=>({id,value})));}catch(error){source({active:true,phase:'recovery-required',volume:0,limit:saved.limit});throw error;}
    if(restartPlayers)for(const unit of saved.units)await service('start',unit);
    remove(journal);
   }
   source({active:false,phase:'off',volume:0});return {active:false};
  },
  async volume(value,limit,sessionId){
   const saved=session();if(!saved||saved.sessionId!==sessionId)throw Error('Bluetooth source changed; adjust the current volume again');
   const ceiling=Math.min(saved.limit,limit),current=await dsp.get();if(blockingFaults(current.faults).length)throw Error('Resolve amplifier faults before increasing volume');
   await dsp.set(bluetoothGainChanges(current.controls,saved.controls,value,ceiling));
   write(journal,{...saved,volume:value,limit:ceiling});source({active:true,sessionId:saved.sessionId,phase:'active',volume:value,limit:ceiling});return {saved:true,volume:value};
  },
  async pair(){
   if(!session())throw Error('Choose the Bluetooth source first');
   const bootId=String(await run('/bin/cat',['/proc/sys/kernel/random/boot_id'])).trim();
   write(directory+'/window.json',{bootId,expiresBootSeconds:uptime()+120},0o640);await adapter('pair');return {pairing:true,seconds:120};
  },
  closePairing,
  async confirm(args){
   const pending=read(directory+'/pairing.json',{});if(!session()||pending.nonce!==args.nonce||pending.expiresAt<Date.now())throw Error('Pairing request expired');
   write(directory+'/decision.json',{nonce:args.nonce,accept:args.accept},0o600);return {confirmed:true};
  },
  async media(action){if(!session())throw Error('Choose the Bluetooth source first');if(!mediaActions.includes(action))throw Error('Unsupported media control');try{await adapter(action);}catch{throw Error('The connected device does not accept media controls right now.');}return {sent:action};},
  async device(action,address){if(!session())throw Error('Choose the Bluetooth source first');await adapter(action,address);if(action==='forget')write(directory+'/forget.json',{address},0o600);return {saved:true};},
 };
}
