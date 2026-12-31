import test from 'node:test';
import assert from 'node:assert/strict';
import {TickCheck,analyseTicks,pcmStatus,pcmParams,louderPcm,playerCommand,tickHints} from '../server/tick-check.js';

const running=(t,hwPtr,extra={})=>({t,state:'RUNNING',hwPtr,avail:1000,mhz:1000,throttle:'0x0',wifi:t*10,volts:null,...extra});
const steady=(from,to,{rate=44.1}={})=>{const out=[];for(let t=from;t<=to;t+=250)out.push(running(t,Math.round(t*rate)));return out;};

test('ALSA status and parameters are parsed from /proc text', () => {
 assert.deepEqual(pcmStatus('state: RUNNING\nowner_pid   : 1\ntrigger_time: 1.0\navail       : 2048\navail_max   : 4096\n-----\nhw_ptr      : 5555\nappl_ptr    : 6000\n'),{state:'RUNNING',hwPtr:5555,avail:2048});
 assert.deepEqual(pcmStatus('closed\n'),{state:'CLOSED',hwPtr:null,avail:null});
 assert.equal(pcmStatus(''),null);
 assert.deepEqual(pcmParams('access: RW_INTERLEAVED\nformat: S32_LE\nsubformat: STD\nchannels: 2\nrate: 44100 (44100/1)\nperiod_size: 1024\nbuffer_size: 4096\n'),{format:'S32_LE',rate:44100,channels:2,periodSize:1024,bufferSize:4096});
 assert.equal(pcmParams('closed\n'),null);
});

test('the Louder card and the player command are found read-only', () => {
 const files={'/proc/asound/card0/id':'vc4hdmi0\n','/proc/asound/card1/id':'LouderRaspberry\n','/proc/42/comm':'squeezelite\n','/proc/42/cmdline':['squeezelite','-o','plughw:CARD=LouderRaspberry,DEV=0','-a','200',''].join('\x00'),'/proc/42/stat':'42 (squeezelite) S 1 42 42 0 -1 4194560 0 0 0 0 0 0 0 0 20 -5 3'};
 const dirs={'/proc/asound':['card0','card1','cards'],'/proc':['1','42','self']};
 const read=p=>files[p]||'',list=p=>dirs[p]||[];
 assert.equal(louderPcm(list,read),'/proc/asound/card1/pcm0p/sub0/');
 assert.deepEqual(playerCommand(list,read),{args:['squeezelite','-o','plughw:CARD=LouderRaspberry,DEV=0','-a','200'],nice:-5});
});

test('ticks right after an amplifier write point at the amplifier, not at chance', () => {
 const samples=steady(0,120000),events=[],ticks=[];
 for(const at of [10000,40000,70000,100000]){events.push({t:at,kind:'manager',detail:'output-volume'});ticks.push(at+700);}
 events.push({t:55000,kind:'manager',detail:'output-level'});events.push({t:57000,kind:'manager',detail:'status'});
 const r=analyseTicks({ticks,samples,events,startedAt:0,endedAt:120000,params:{bufferSize:4096,rate:44100}});
 assert.equal(r.summary,'likely');
 assert.equal(r.causes[0].id,'amp-write');
 assert.equal(r.causes[0].matched,4);
 assert.deepEqual(r.causes[0].details,['output-volume']);
 assert.equal(r.explained,4);
 assert.equal(r.causes.find(c=>c.id==='amp-read').verdict,'unlikely');
 assert.deepEqual(r.causes.find(c=>c.id==='system').details,['status']);
});

test('output stalls and underruns are found from the hardware pointer', () => {
 const samples=steady(0,60000);
 // A stall at 20 s (pointer did not move), an underrun at 40 s.
 const i=samples.findIndex(s=>s.t===20000);samples[i]={...samples[i],hwPtr:samples[i-1].hwPtr};
 const j=samples.findIndex(s=>s.t===40000);samples[j]={...samples[j],state:'XRUN'};
 const r=analyseTicks({ticks:[20500,40800],samples,events:[],startedAt:0,endedAt:60000,params:{bufferSize:4096,rate:44100}});
 const ids=r.causes.filter(c=>c.verdict!=='unlikely').map(c=>c.id);
 assert.ok(ids.includes('underrun')||ids.includes('stall'));
 assert.equal(r.explained,2);
});

test('a late timer is not mistaken for a stall', () => {
 const samples=[];let t=0;for(let k=0;k<200;k++){t+=k%7===0?400:200;samples.push(running(t,Math.round(t*44.1)));}
 const r=analyseTicks({ticks:[],samples,events:[],startedAt:0,endedAt:t,params:null});
 assert.equal(r.causes.find(c=>c.id==='stall'),undefined);
 assert.equal(r.summary,'no-ticks');
});

test('ticks that coincide with nothing say so', () => {
 const samples=steady(0,90000),events=[{t:5000,kind:'track'}];
 const r=analyseTicks({ticks:[30000,60000,80000],samples,events,startedAt:0,endedAt:90000,params:null});
 assert.equal(r.summary,'none');
 assert.equal(r.explained,0);
});

test('CPU frequency steps, power flags and Wi-Fi bursts become their own causes', () => {
 const samples=steady(0,60000);
 for(const s of samples){if(s.t>=30000)s.mhz=600;if(s.t>=45000)s.throttle='0x50005';}
 const k=samples.findIndex(s=>s.t===15000);for(let n=k;n<samples.length;n++)samples[n].wifi+=200000;
 const r=analyseTicks({ticks:[15400,30300,45600],samples,events:[],startedAt:0,endedAt:60000,params:null});
 const by=Object.fromEntries(r.causes.map(c=>[c.id,c]));
 assert.equal(by.cpu.matched,1);assert.deepEqual(by.cpu.details,['1000→600']);
 assert.equal(by.power.matched,1);
 assert.equal(by.wifi.matched,1);
 assert.equal(r.explained,3);
});

test('hints name settings that can tick without an event', () => {
 assert.deepEqual(tickHints({automaticSound:true,makeUpDb:1.2,throttle:{sinceBoot:{underVoltage:true}},params:{rate:44100,bufferSize:1024}}),['under-voltage-since-boot','automatic-sound-on','volume-make-up','small-buffer']);
 assert.deepEqual(tickHints({automaticSound:false,makeUpDb:0,params:{rate:44100,bufferSize:8192}}),[]);
});

test('the tick check runs, takes taps, stops on time and keeps only the result', () => {
 let now=1000;const timers=[];
 const fake={setInterval:(f,ms)=>{const h={f,ms,kind:'i'};timers.push(h);return h;},clearInterval:h=>{h.cleared=true;},setTimeout:(f,ms)=>{const h={f,ms,kind:'t'};timers.push(h);return h;},clearTimeout:h=>{h.cleared=true;}};
 const files={'/proc/asound/card1/id':'LouderRaspberry','/proc/asound/card1/pcm0p/sub0/hw_params':'format: S32_LE\nchannels: 2\nrate: 44100\nperiod_size: 1024\nbuffer_size: 8192\n'};
 let ptr=0;const read=p=>p.endsWith('/status')?`state: RUNNING\navail       : 100\nhw_ptr      : ${ptr}\n`:p.endsWith('scaling_cur_freq')?'1000000':files[p]||'';
 let changes=0;
 const check=new TickCheck({read,list:p=>p==='/proc/asound'?['card1']:[],power:()=>'',now:()=>now,timers:fake,onChange:()=>changes++,context:()=>({automaticSound:false,volume:12})});
 assert.throws(()=>check.mark(),/Start the tick check/);
 assert.throws(()=>check.start(5),/30 to 600/);
 const started=check.start(60);
 assert.equal(started.state,'running');assert.equal(started.secondsLeft,60);
 const tick=timers.find(t=>t.kind==='i');
 for(let k=0;k<200;k++){now+=250;ptr+=11025;tick.f();if(k===40)check.note('manager','dsp-set');if(k===41){now+=0;check.mark();}}
 check.mark();check.mark();// a double tap within 300 ms counts once
 assert.equal(check.status().ticks,2);
 now=1000+60000;tick.f();
 const done=check.status();
 assert.equal(done.state,'done');assert.equal(done.running,false);
 assert.equal(done.result.ticks,2);
 assert.equal(done.result.setup.bufferMs,186);
 assert.equal(done.result.setup.volume,12);
 assert.equal(check.samples.length,0);
 assert.ok(timers.filter(t=>t.kind==='i').every(t=>t.cleared));
 assert.ok(changes>=3);
 check.note('manager','x');assert.equal(check.events.length,0);
 assert.equal(check.cancel().state,'idle');
});
