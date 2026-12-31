import {readFileSync,readdirSync} from 'node:fs';
import {throttlePaths,throttleTelemetry} from './host-telemetry.js';
import {readPowerFile} from './power-telemetry.js';
/**
 * 3.30.9 (owner, 31 December 2026: "fix dit helemaal voor mij, niet zo veel stappen, doe het automatisch"):
 * a built-in tick check. While music plays, TuneBox samples what could cause a tick four times a second and the
 * owner taps "I hear a tick". Afterwards it compares the taps with what happened just before each one.
 *
 * READ-ONLY: it reads /proc and /sys files and notes the commands TuneBox itself sends to the manager. It never
 * changes a volume, gain, EQ, service or setting, and it starts no program.
 */
const readText=p=>{try{return readFileSync(p,'utf8').slice(0,16384);}catch{return '';}};
const listDir=p=>{try{return readdirSync(p);}catch{return [];}};
/** Ticks are heard, then tapped: the cause comes 0.1–2 s before the tap (or just after, for a quick hand). */
export const tickWindow=Object.freeze({before:2000,after:400});
export const tickDefaults=Object.freeze({seconds:180,minSeconds:30,maxSeconds:600,sampleMs:250,maxTicks:200,maxEvents:4000});
/** Manager commands that touch the amplifier: reads (I2C) and writes. Other commands are system tasks. */
const ampReads=new Set(['output-level','dsp','dsp-auto-status']);
const ampWrites=new Set(['output-volume','output-start','local-volume','local-standby','dsp-set','dsp-auto-update','dsp-auto-config','dsp-initialize','bluetooth-volume']);
export function louderPcm(list=listDir,read=readText){
 const card=list('/proc/asound').filter(v=>/^card\d+$/.test(v)).find(v=>/Louder/i.test(read('/proc/asound/'+v+'/id')));
 return card?'/proc/asound/'+card+'/pcm0p/sub0/':null;
}
/** /proc/asound/cardN/pcm0p/sub0/status: "state: RUNNING", "hw_ptr      : 123", "avail       : 456". */
export function pcmStatus(text){
 const s=String(text||'');if(!s.trim())return null;if(/^closed/m.test(s))return {state:'CLOSED',hwPtr:null,avail:null};
 const num=k=>{const m=new RegExp('^'+k+'\\s*:\\s*(-?\\d+)','m').exec(s);return m?Number(m[1]):null;};
 return {state:/^state:\s*(\w+)/m.exec(s)?.[1]||'unknown',hwPtr:num('hw_ptr'),avail:num('avail')};
}
export function pcmParams(text){
 const s=String(text||''),field=k=>new RegExp('^'+k+':\\s*(\\S+)','m').exec(s)?.[1]||null,n=k=>Number(field(k))||null;
 if(!s.trim()||/^closed/m.test(s))return null;
 return {format:field('format'),rate:n('rate'),channels:n('channels'),periodSize:n('period_size'),bufferSize:n('buffer_size')};
}
/** The player's own command line (Squeezelite): buffers (-a, -b), output (-o) and rate options (-r, -R). */
export function playerCommand(list=listDir,read=readText){
 for(const pid of list('/proc').filter(v=>/^\d+$/.test(v))){
  if(read('/proc/'+pid+'/comm').trim()!=='squeezelite')continue;
  const args=read('/proc/'+pid+'/cmdline').split('\0').filter(Boolean).slice(0,40).map(a=>a.slice(0,120));
  const nice=Number(read('/proc/'+pid+'/stat').split(') ')[1]?.split(' ')[16]);
  return {args,nice:Number.isFinite(nice)?nice:null};
 }
 return null;
}
function powerVolts(text){try{const v=JSON.parse(text||'null');const volts=v?.ina228?.volts??v?.volts;return Number.isFinite(volts)&&volts>0&&volts<85?volts:null;}catch{return null;}}
function wifiBytes(read){const n=Number(read('/sys/class/net/wlan0/statistics/tx_bytes'))+Number(read('/sys/class/net/wlan0/statistics/rx_bytes'));return Number.isFinite(n)?n:null;}
const median=values=>{const v=values.filter(Number.isFinite).sort((a,b)=>a-b);return v.length?v[Math.floor(v.length/2)]:0;};
/**
 * Turns the samples into "incidents" per possible cause, then counts how many taps had one in their window.
 * `chance` is the share of the measurement covered by those windows: what random taps would hit.
 */
export function analyseTicks({ticks=[],samples=[],events=[],startedAt,endedAt,params=null}){
 const duration=Math.max(1,endedAt-startedAt),incidents={};
 const add=(id,t,detail)=>{(incidents[id]||=[]).push(detail===undefined?{t}:{t,detail});};
 const steps=[];
 for(let i=1;i<samples.length;i++){
  const a=samples[i-1],b=samples[i];
  if(a.state!==b.state){
   if(b.state==='XRUN')add('underrun',b.t);
   else if(a.state==='RUNNING'&&b.state!=='RUNNING')add('stream',b.t,'stop');
   else if(b.state==='RUNNING')add('stream',b.t,'start');
  }
  if(a.state==='RUNNING'&&b.state==='RUNNING'&&Number.isFinite(a.hwPtr)&&Number.isFinite(b.hwPtr)&&b.t>a.t){const step=b.hwPtr-a.hwPtr;steps.push(step/(b.t-a.t));if(step<=0)add('stall',b.t);}
  if(b.state==='RUNNING'&&params?.bufferSize&&Number.isFinite(b.avail)&&b.avail>=params.bufferSize*.9&&!(a.avail>=params.bufferSize*.9))add('nearly-empty',b.t);
  if(Number.isFinite(a.mhz)&&Number.isFinite(b.mhz)&&a.mhz!==b.mhz)add('cpu',b.t,a.mhz+'→'+b.mhz);
  if(a.throttle&&b.throttle&&a.throttle!==b.throttle)add('power',b.t,b.throttle);
 }
 // A sample that moved much less than usual for the time that passed also means the output stalled for a moment.
 // Steps are frames per millisecond, so a late timer does not look like a stall. Only gaps over 150 ms count:
 // the pointer moves a period at a time.
 const usual=median(steps);
 if(usual>0)for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i],dt=b.t-a.t,step=b.hwPtr-a.hwPtr;if(a.state==='RUNNING'&&b.state==='RUNNING'&&dt>=150&&step>0&&step<usual*dt*.5)add('stall',b.t);}
 const volts=samples.filter(s=>Number.isFinite(s.volts)),usualVolts=median(volts.map(s=>s.volts));
 for(let i=1;i<volts.length;i++)if(volts[i].volts<usualVolts-.25&&!(volts[i-1].volts<usualVolts-.25))add('voltage',volts[i].t,volts[i].volts.toFixed(2)+' V');
 const radio=[];for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i];if(Number.isFinite(a.wifi)&&Number.isFinite(b.wifi)&&b.t>a.t)radio.push({t:b.t,rate:(b.wifi-a.wifi)/((b.t-a.t)/1000)});}
 const usualRadio=median(radio.map(r=>r.rate));
 for(let i=0;i<radio.length;i++)if(radio[i].rate>Math.max(usualRadio*4,64*1024)&&!(radio[i-1]?.rate>Math.max(usualRadio*4,64*1024)))add('wifi',radio[i].t,Math.round(radio[i].rate/1024)+' KB/s');
 for(const e of events){
  if(e.kind==='track')add('track',e.t);
  else if(e.kind==='manager')add(ampWrites.has(e.detail)?'amp-write':ampReads.has(e.detail)?'amp-read':'system',e.t,e.detail);
  else if(e.kind==='volume')add('volume',e.t);
 }
 const order=['underrun','stall','nearly-empty','stream','amp-write','amp-read','system','volume','track','cpu','power','voltage','wifi'];
 const causes=order.filter(id=>incidents[id]?.length).map(id=>{
  const list=incidents[id],near=tick=>list.filter(x=>x.t>=tick-tickWindow.before&&x.t<=tick+tickWindow.after);
  const matched=ticks.filter(tick=>near(tick).length>0);
  // Share of the time a random tap would land near one of these incidents (overlapping windows merged).
  let covered=0,end=-Infinity;for(const x of [...list].sort((a,b)=>a.t-b.t)){const from=Math.max(x.t-tickWindow.after,startedAt,end),to=Math.min(x.t+tickWindow.before,endedAt);if(to>from)covered+=to-from;end=Math.max(end,to);}
  const chance=Math.min(1,covered/duration),share=ticks.length?matched.length/ticks.length:0;
  const verdict=ticks.length&&matched.length>=2&&share>=.5&&share>=chance*2?'likely':ticks.length&&matched.length>=1&&share>chance*1.5?'possible':'unlikely';
  const details=[...new Set(list.map(x=>x.detail).filter(Boolean))].slice(0,6);
  return {id,count:list.length,matched:matched.length,chance:Math.round(chance*100)/100,verdict,details};
 });
 const rank={likely:0,possible:1,unlikely:2};causes.sort((a,b)=>rank[a.verdict]-rank[b.verdict]||b.matched-a.matched);
 const explained=ticks.filter(tick=>causes.some(c=>c.verdict!=='unlikely'&&incidents[c.id].some(x=>x.t>=tick-tickWindow.before&&x.t<=tick+tickWindow.after))).length;
 const summary=!ticks.length?'no-ticks':causes.some(c=>c.verdict==='likely')?'likely':causes.some(c=>c.verdict==='possible')?'possible':'none';
 return {summary,ticks:ticks.length,explained,durationSeconds:Math.round(duration/1000),samples:samples.length,causes,
  ticksAt:ticks.slice(0,60).map(t=>Math.round((t-startedAt)/100)/10)};
}
/** Things that can tick without any event: worth saying even with no tap at all. */
export function tickHints(snapshot){
 const hints=[],args=snapshot?.player?.args||[],p=snapshot?.params,t=snapshot?.throttle;
 if(t?.sinceBoot?.underVoltage)hints.push('under-voltage-since-boot');
 if(t?.sinceBoot?.frequencyCapped||t?.sinceBoot?.throttled)hints.push('throttled-since-boot');
 if(snapshot?.automaticSound===true)hints.push('automatic-sound-on');
 if(Number.isFinite(snapshot?.makeUpDb)&&snapshot.makeUpDb>0)hints.push('volume-make-up');
 if(args.some(a=>/^plughw:/.test(a))&&p?.rate&&snapshot?.songRate&&p.rate!==snapshot.songRate)hints.push('rate-converted');
 if(p?.bufferSize&&p?.rate&&p.bufferSize/p.rate<.05)hints.push('small-buffer');
 if(snapshot?.audioAnalysis===true)hints.push('audio-analysis-on');
 return hints;
}
export class TickCheck{
 constructor({read=readText,list=listDir,power=()=>readPowerFile(),now=Date.now,context=()=>({}),onChange=()=>{},timers={setInterval,clearInterval,setTimeout,clearTimeout}}={}){
  Object.assign(this,{read,list,power,now,context,onChange,timers});this.state='idle';this.result=null;this.ticks=[];this.samples=[];this.events=[];
 }
 status(){
  const running=this.state==='running';
  return {state:this.state,running,startedAt:this.startedAt||null,endsAt:running?this.endsAt:null,ticks:this.ticks.length,
   secondsLeft:running?Math.max(0,Math.ceil((this.endsAt-this.now())/1000)):0,result:this.state==='done'?this.result:null};
 }
 start(seconds=tickDefaults.seconds){
  if(!Number.isInteger(seconds)||seconds<tickDefaults.minSeconds||seconds>tickDefaults.maxSeconds)throw Error('Choose 30 to 600 seconds');
  this.stopTimers();this.ticks=[];this.samples=[];this.events=[];this.result=null;
  this.base=louderPcm(this.list,this.read);this.params=this.base?pcmParams(this.read(this.base+'hw_params')):null;
  const throttle=throttlePaths.map(p=>throttleTelemetry(this.read(p))).find(Boolean)||null;
  let context={};try{context=this.context()||{};}catch{}
  this.snapshot={...context,throttle,params:this.params,player:playerCommand(this.list,this.read),card:this.base?'found':'missing'};
  this.startedAt=this.now();this.endsAt=this.startedAt+seconds*1000;this.state='running';
  this.sample();
  this.clock=this.timers.setInterval(()=>this.sample(),tickDefaults.sampleMs);this.clock.unref?.();
  this.end=this.timers.setTimeout(()=>this.stop(),seconds*1000+50);this.end.unref?.();
  this.onChange();return this.status();
 }
 sample(){
  if(this.state!=='running')return;
  if(this.now()>=this.endsAt){this.stop();return;}
  const s=this.base?pcmStatus(this.read(this.base+'status')):null;
  if(!this.params&&s?.state==='RUNNING'&&this.base)this.params=pcmParams(this.read(this.base+'hw_params'));
  const mhz=Number(this.read('/sys/devices/system/cpu/cpu0/cpufreq/scaling_cur_freq'))/1000;
  const throttle=throttlePaths.map(p=>this.read(p).trim()).find(Boolean)||null;
  if(this.samples.length<tickDefaults.maxEvents)this.samples.push({t:this.now(),state:s?.state||'unknown',hwPtr:s?.hwPtr??null,avail:s?.avail??null,mhz:mhz>0?mhz:null,throttle,wifi:wifiBytes(this.read),volts:this.samples.length%4===0?powerVolts(this.power()):null});
 }
 /** Something TuneBox itself did (a manager command, a new song, a volume change). Only while measuring. */
 note(kind,detail){
  if(this.state!=='running'||this.events.length>=tickDefaults.maxEvents)return;
  this.events.push({t:this.now(),kind,detail:typeof detail==='string'?detail.slice(0,40):undefined});
 }
 mark(){
  if(this.state!=='running')throw Error('Start the tick check first');
  if(this.ticks.length>=tickDefaults.maxTicks)throw Error('Enough ticks marked');
  const t=this.now();if(this.ticks.length&&t-this.ticks.at(-1)<300)return this.status();
  this.ticks.push(t);this.onChange();return this.status();
 }
 stop(){
  if(this.state!=='running')return this.status();
  this.stopTimers();const endedAt=Math.min(this.now(),this.endsAt);
  const analysis=analyseTicks({ticks:this.ticks,samples:this.samples,events:this.events,startedAt:this.startedAt,endedAt,params:this.params});
  const snap=this.snapshot||{};
  this.result={...analysis,hints:tickHints(snap),finishedAt:new Date(this.now()).toISOString(),
   setup:{card:snap.card,rate:snap.params?.rate??null,format:snap.params?.format??null,bufferMs:snap.params?.bufferSize&&snap.params?.rate?Math.round(snap.params.bufferSize/snap.params.rate*1000):null,
    periodMs:snap.params?.periodSize&&snap.params?.rate?Math.round(snap.params.periodSize/snap.params.rate*1000):null,player:snap.player?.args?.slice(1)||null,playerNice:snap.player?.nice??null,
    throttle:snap.throttle?.raw||null,automaticSound:snap.automaticSound??null,makeUpDb:snap.makeUpDb??null,volume:snap.volume??null,source:snap.source||null}};
  this.state='done';this.samples=[];this.events=[];this.onChange();return this.status();
 }
 cancel(){this.stopTimers();this.state='idle';this.result=null;this.samples=[];this.events=[];this.ticks=[];this.onChange();return this.status();}
 stopTimers(){if(this.clock)this.timers.clearInterval(this.clock);if(this.end)this.timers.clearTimeout(this.end);this.clock=this.end=null;}
}
