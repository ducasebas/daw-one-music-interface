import {powerTelemetry,readPowerFile} from './power-telemetry.js';
import {readFileSync,readdirSync,statfsSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {cpus,loadavg,uptime,release as kernel,arch} from 'node:os';
const read=p=>{if(p==='/run/daw-one-power/readings.json')return readPowerFile();try{return readFileSync(p,'utf8').slice(0,65536).trim();}catch{return '';}};
const list=p=>{try{return readdirSync(p).slice(0,32);}catch{return [];}};
export function memoryTelemetry(text,pressure=''){
 const kb=k=>{const m=text.match(new RegExp('^'+k+':\\s+(\\d+)','m'));return m?Number(m[1])*1024:null;};
 const total=kb('MemTotal'),available=kb('MemAvailable'),swapTotal=kb('SwapTotal'),swapFree=kb('SwapFree');
 const m=pressure.match(/^some avg10=([\d.]+)/m),psi10=m?Number(m[1]):null;
 const fraction=total&&available!==null?available/total:null;
 return {totalBytes:total,availableBytes:available,usedBytes:total&&available!==null?total-available:null,swapUsedBytes:swapTotal!==null&&swapFree!==null?swapTotal-swapFree:null,psi10,pressure:fraction===null?'unknown':fraction<.08||psi10>=10?'high':fraction<.2||psi10>=1?'moderate':'low',method:'Linux MemAvailable and 10-second memory stall pressure (PSI); not the Apple algorithm'};
}
export function cpuTicks(text){const m=text.match(/^cpu\s+([\d ]+)/m);if(!m)return null;const v=m[1].trim().split(/\s+/).map(Number);return {total:v.slice(0,8).reduce((a,b)=>a+b,0),idle:(v[3]||0)+(v[4]||0)};}
/**
 * Raspberry Pi firmware throttle flags (same bits as `vcgencmd get_throttled`): what is happening now and what
 * happened since boot. Read-only; null when the kernel does not expose them (not a Pi, or a different path).
 */
export const throttlePaths=['/sys/devices/platform/soc/soc:firmware/get_throttled','/sys/devices/platform/soc/soc:firmware/raspberrypi-hwmon/get_throttled'];
export function throttleTelemetry(text){
 const raw=String(text||'').trim();if(!/^(0x)?[0-9a-f]{1,8}$/i.test(raw))return null;const v=parseInt(raw,16);
 const bits=offset=>({underVoltage:!!(v&1<<offset),frequencyCapped:!!(v&2<<offset),throttled:!!(v&4<<offset),softTemperatureLimit:!!(v&8<<offset)});
 return {raw:'0x'+v.toString(16),now:bits(0),sinceBoot:bits(16)};
}
/**
 * 3.18: the SD card and the root filesystem, from sysfs and statfs (read-only). The owner's update failures pointed at
 * an 8 GB card from 2018; this makes the card's make, age and fill level visible in Sensors.
 */
export const cardMakers=Object.freeze({'0x000003':'SanDisk','0x00001b':'Samsung','0x000002':'Toshiba / Kingston','0x000041':'Kingston','0x000027':'Phison','0x000028':'Lexar','0x000074':'Transcend','0x00009f':'Kingston','0x0000ad':'Longsys'});
export function storageTelemetry(read,statfs=p=>statfsSync(p),now=Date.now()){
 const dev='/sys/block/mmcblk0';const name=read(dev+'/device/name'),manfid=read(dev+'/device/manfid').toLowerCase(),date=read(dev+'/device/date'),sectors=Number(read(dev+'/size'));
 const card=name||manfid?{name:/^[\x20-\x7e]{1,16}$/.test(name)?name:null,maker:cardMakers[manfid]||null,manfid:/^0x[0-9a-f]{6}$/.test(manfid)?manfid:null,
  made:/^\d{2}\/\d{4}$/.test(date)?date:null,capacityBytes:Number.isFinite(sectors)&&sectors>0?sectors*512:null}:null;
 if(card?.made){const [m,y]=card.made.split('/').map(Number);card.ageYears=Math.max(0,Math.floor((now-Date.UTC(y,m-1,1))/(365.25*86400000)));}
 let filesystem=null;try{const s=statfs('/');const total=s.blocks*s.bsize,free=s.bavail*s.bsize;if(total>0)filesystem={totalBytes:total,freeBytes:free,usedPercent:Math.round(100*(1-free/total))};}catch{}
 const warnings=[];if(card?.ageYears>=5)warnings.push('old');if(filesystem?.usedPercent>=85)warnings.push('full');if(card?.capacityBytes&&card.capacityBytes<16e9)warnings.push('small');
 return card||filesystem?{card,filesystem,warnings}:null;
}
export class HostTelemetry{
 constructor({readFile=read,files=list,now=Date.now,execute=execFile}={}){this.read=readFile;this.files=files;this.now=now;this.execute=execute;this.previous=null;this.value={};this.version=null;this.lastVersion=0;this.sample();}
 sample(){
  const now=this.now(),ticks=cpuTicks(this.read('/proc/stat')),prior=this.previous;
  const cpuPercent=ticks&&prior&&ticks.total>prior.total?Math.max(0,Math.min(100,100*(1-(ticks.idle-prior.idle)/(ticks.total-prior.total)))):null;this.previous=ticks;
  const number=(p,scale=1)=>{const v=this.read(p);return v!==''&&Number.isFinite(Number(v))?Number(v)/scale:null;};
  const fan=this.files('/sys/class/hwmon').flatMap(d=>this.files('/sys/class/hwmon/'+d).filter(n=>/^fan\d+_input$/.test(n)).map(n=>number('/sys/class/hwmon/'+d+'/'+n))).find(v=>v!==null);
  const interfaces=this.files('/sys/class/net').filter(n=>/^(eth|en|wl)[a-zA-Z0-9_-]{0,20}$/.test(n)).map(name=>({name,up:this.read('/sys/class/net/'+name+'/operstate')==='up',speedMbps:name.startsWith('wl')?null:number('/sys/class/net/'+name+'/speed')})).map(v=>({...v,speedMbps:v.speedMbps>0?v.speedMbps:null}));
  let backlight=null;try{const v=JSON.parse(this.read('/run/daw-one-display/status.json'));if(v.supported&&Number.isFinite(v.observedAt)&&now-v.observedAt<5000&&now>=v.observedAt-1000)backlight=v;}catch{}
  let power=null;try{const raw=this.read('/run/daw-one-power/readings.json');if(raw.length<=16384)power=powerTelemetry(JSON.parse(raw),now);}catch{}
  const temp=number('/sys/class/thermal/thermal_zone0/temp',1000);
  if(!this.storageAt||now-this.storageAt>60000){this.storageAt=now;this.storage=storageTelemetry(this.read,undefined,now);}
  const throttle=throttlePaths.map(p=>throttleTelemetry(this.read(p))).find(Boolean)||null;
  this.value={observedAt:now,throttle,cpu:{usagePercent:cpuPercent,load1:loadavg()[0],cores:cpus().length,temperatureC:temp},memory:memoryTelemetry(this.read('/proc/meminfo'),this.read('/proc/pressure/memory')),storage:this.storage??null,fanRpm:fan??null,interfaces,backlight,power,hardware:{model:this.read('/proc/device-tree/model').replace(/\0/g,'').slice(0,120)||'Unknown host',kernel:kernel(),architecture:arch(),uptimeSeconds:Math.round(uptime())},chromiumVersion:this.version};
  if(now-this.lastVersion>3600000){this.lastVersion=now;this.execute('/usr/bin/chromium',['--version'],{timeout:3000,maxBuffer:1024},(error,out)=>{if(!error&&/^Chromium [\w .+~:-]{1,130}/.test(out))this.version=out.trim().slice(0,140);});}
  return this.value;
 }
}
