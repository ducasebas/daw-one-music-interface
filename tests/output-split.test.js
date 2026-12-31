import test from 'node:test';
import assert from 'node:assert/strict';
import {outputVolumeController,outputSplit,parseAnalogGain,analogCut,outputRaw,lowLevel,outputRange} from '../deploy/manager/output-volume.mjs';

// 3.30.11: at low volume part of the attenuation moves to the amplifier's Analog Gain (owner's listening test, 31 Dec 2026).
const digitalText=n=>`numid=1,iface=MIXER,name='Digital Volume'\n  ; type=INTEGER,access=rw---R--,values=1,min=0,max=127,step=0\n  : values=${n}\n`;
const analogText=n=>`numid=2,iface=MIXER,name='Analog Gain'\n  ; type=INTEGER,access=rw---R--,values=1,min=0,max=31,step=0\n  : values=${n}\n  | dBscale-min=-15.50dB,step=0.50dB,mute=0\n`;
const total=(d,a)=>d===0?0:d-(31-a)/2;
function amplifier({digital=79,analog=31,hasAnalog=true,limit=async()=>100,saved}={}){
 const hw={digital,analog},timeline=[],writes=[],files=new Map(saved?[['/volume',saved]]:[]);
 const run=async(program,args)=>{
  assert.equal(program,'/usr/bin/amixer');
  if(args.includes('cget')){
   if(args.at(-1)==='name=Digital Volume')return digitalText(hw.digital);
   assert.equal(args.at(-1),'name=Analog Gain');
   if(!hasAnalog)throw Object.assign(Error('absent'),{stdout:'',stderr:'amixer: Cannot find the given element from control sysdefault:1\n'});
   return analogText(hw.analog);
  }
  assert.ok(args.includes('-q'));const name=args.at(-2),value=Number(args.at(-1));
  if(name==='name=Digital Volume'){assert.ok(value>=0&&value<=103,'never a digital boost');hw.digital=value;}
  else{assert.equal(name,'name=Analog Gain');assert.ok(hasAnalog);assert.ok(value>=1&&value<=31);hw.analog=value;}
  writes.push([name.slice(5),value]);timeline.push(total(hw.digital,hw.analog));return '';
 };
 const controller=outputVolumeController({run,path:'/volume',read:p=>files.get(p),write:(p,v)=>files.set(p,structuredClone(v)),limit,sleep:async()=>{},clock:(()=>{let t=0;return()=>t+=1000;})()});
 return {controller,hw,timeline,writes};
}

test('the analog gain control is verified strictly; odd half-dB values never make the estimate quieter',()=>{
 assert.equal(parseAnalogGain(analogText(19)),19);
 assert.equal(parseAnalogGain(analogText(31).replace(/\n  \|.*\n/,'\n')),31);
 assert.throws(()=>parseAnalogGain(analogText(19).replace('-15.50dB','-31.00dB')));
 assert.throws(()=>parseAnalogGain(digitalText(19)));
 assert.equal(analogCut(31),0);assert.equal(analogCut(19),6);assert.equal(analogCut(30),0);assert.equal(analogCut(1),15);
});

test('every volume step plays exactly as loud as before, with no digital boost and the digital level kept up at low volume',()=>{
 for(let step=1;step<=100;step++){
  const level=outputRaw(step),split=outputSplit(level,0);
  assert.equal(split.digital-split.cut,level,'same total at step '+step);
  assert.ok(split.digital<=outputRange.unity&&split.cut>=0&&split.cut<=15);
  if(level>=lowLevel.min-15)assert.ok(split.digital>=lowLevel.min,'no tick zone at step '+step);
  else assert.equal(split.cut,15);
 }
 // The owner's level: Digital Volume 79 ticked; now it plays with the digital level at 92.
 assert.deepEqual(outputSplit(79,0),{digital:92,cut:13});
 // Loud levels are untouched, and a kept split does not move while the digital level stays in range.
 assert.deepEqual(outputSplit(100,0),{digital:100,cut:0});assert.deepEqual(outputSplit(80,13),{digital:93,cut:13});
 assert.deepEqual(outputSplit(0,13),{digital:0,cut:13});
});

test('turning the knob through the whole range is never louder than the start or the end, and ordinary turns write only the digital volume',async()=>{
 const amp=amplifier({digital:103,analog:31});const c=amp.controller;const {sessionId}=await c.get();
 let previous=103;
 for(const step of [100,80,60,55,50,45,40,30,20,10,1,10,20,30,40,50,60,80,100]){
  amp.timeline.length=0;amp.writes.length=0;
  const view=await c.set({value:step,sessionId});const level=outputRaw(step);
  assert.equal(view.raw,level);assert.equal(total(amp.hw.digital,amp.hw.analog),level);assert.equal(view.value,step);
  for(const t of amp.timeline)assert.ok(t<=Math.max(previous,level)+1e-9,`step ${step}: ${t} above ${previous}/${level}`);
  previous=level;
 }
 // Small turns inside the split's range: one digital write each, no analog write.
 await c.set({value:45,sessionId});amp.writes.length=0;await c.set({value:50,sessionId});await c.set({value:55,sessionId});
 assert.deepEqual(amp.writes.map(w=>w[0]),['Digital Volume','Digital Volume']);
});

test('the ceiling, mute and soft mute work on the total level',async()=>{
 const amp=amplifier({digital:50,analog:31,limit:async()=>40});const c=amp.controller;const {sessionId}=await c.get();
 await assert.rejects(c.set({value:41,sessionId}),/limit/);
 await c.set({value:30,sessionId});assert.equal(total(amp.hw.digital,amp.hw.analog),outputRaw(30));assert.ok(amp.hw.analog<31);
 const analog=amp.hw.analog;
 const muted=await c.set({muted:true});assert.equal(muted.muted,true);assert.equal(amp.hw.digital,0);assert.equal(amp.hw.analog,analog,'mute leaves the analog stage alone');
 await c.set({muted:false});assert.equal(total(amp.hw.digital,amp.hw.analog),outputRaw(30));
 const soft=await c.set({muted:true,muteLevel:2});assert.equal(soft.value,2);assert.equal(total(amp.hw.digital,amp.hw.analog),outputRaw(2));
});

test('startup applies the split to a level saved by older software; install and rollback put it back first',async()=>{
 const amp=amplifier({digital:79,analog:31,saved:{schema:1,value:60,muted:false}});const c=amp.controller;
 const view=await c.restore();assert.equal(view.raw,79);assert.deepEqual(amp.hw,{digital:92,analog:5});assert.equal(view.analogCutDb,13);
 // Never louder on the way: the analog stage goes down first.
 assert.deepEqual(amp.writes,[['Analog Gain',5],['Digital Volume',92]]);assert.ok(amp.timeline.every(t=>t<=79));
 amp.writes.length=0;amp.timeline.length=0;
 const neutral=await c.neutral();assert.equal(neutral.raw,79);assert.deepEqual(amp.hw,{digital:79,analog:31});
 assert.deepEqual(amp.writes,[['Digital Volume',79],['Analog Gain',31]]);assert.ok(amp.timeline.every(t=>t<=79));
 // A second restore with the same saved level splits again; a neutral amplifier stays untouched by get().
 await c.get();assert.deepEqual(amp.hw,{digital:79,analog:31});
 await c.restore();assert.deepEqual(amp.hw,{digital:92,analog:5});
});

test('a hand-set analog gain is read as part of the total; a missing analog control keeps the old digital-only behaviour',async()=>{
 const manual=amplifier({digital:85,analog:19});assert.equal((await manual.controller.get()).raw,79);
 const old=amplifier({digital:79,hasAnalog:false});const c=old.controller;const {sessionId}=await c.get();
 await c.set({value:30,sessionId});await c.set({value:80,sessionId});await c.neutral();
 assert.ok(old.writes.every(w=>w[0]==='Digital Volume'));assert.equal(old.hw.digital,outputRaw(80));
 assert.equal((await c.get()).analogCutDb,undefined);
});
