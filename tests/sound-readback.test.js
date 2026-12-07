import test from 'node:test';
import assert from 'node:assert/strict';
import {soundCurve} from '../shared/dsp-settings.js';
import {readbackSound} from '../src/sound-readback.js';

const frequencies=[20,32,50,80,125,200,315,500,800,1250,2000,3150,5000,8000,16000];
const controls=(sound)=>{
 const base=frequencies.map((hz,i)=>({id:i+2,name:String(hz).padStart(5,'0')+' Hz',type:'INTEGER',min:-15,max:15,value:0}));
 base.push(...['Left','Right'].map((side,i)=>({id:23+i,name:'Channel '+side+' Gain',type:'INTEGER',min:-110,max:0,value:-9})),{id:22,name:'Equalizer',type:'ENUMERATED',min:0,max:1,value:0,options:[{value:0,label:'On'},{value:1,label:'Off'}]});
 return sound?soundCurve(base,sound):base;
};

test('3.28.3: the saved tone is kept when it matches what the EQ reads back',()=>{
 const sound={preset:'warm',bass:2,treble:-1,loudness:false};
 assert.deepEqual(readbackSound(controls(sound),sound),{sound,state:'matched'});
});
test('3.28.3: the owner\'s case — saved Bass +3 but the EQ reads Bass 0 — shows the real tone, so +3 is not re-applied',()=>{
 const real=controls({preset:'warm',bass:0}),result=readbackSound(real,{preset:'warm',bass:3});
 assert.equal(result.state,'corrected');assert.equal(result.sound.bass,0);assert.equal(result.sound.preset,'warm');
 // Changing only the treble from here keeps the bass at what the EQ really does.
 const next=soundCurve(real,{...result.sound,treble:-2}),low=next.find(c=>c.name==='00080 Hz').value,before=real.find(c=>c.name==='00080 Hz').value;
 assert.ok(low<=before,'the bass is not raised again');
});
test('3.28.3: an EQ shaped in the advanced controls is reported as custom, and channel gains never matter',()=>{
 const custom=controls({preset:'flat'});custom.find(c=>c.name==='00500 Hz').value=-7;
 assert.equal(readbackSound(custom,{preset:'flat'}).state,'custom');
 const louder=controls({preset:'warm'}).map(c=>/Gain$/.test(c.name)?{...c,value:-20}:c);
 assert.equal(readbackSound(louder,{preset:'warm'}).state,'matched');
 assert.equal(readbackSound(null,{preset:'warm'}).state,'unknown');
});
test('3.28.3: a flat EQ reads back as plain Flat, not as an equal boost that normalizes to flat (warm + treble +3)',()=>{
 const flat=controls({preset:'flat'}),result=readbackSound(flat,{preset:'warm',bass:0,treble:0});
 assert.equal(result.state,'corrected');assert.deepEqual([result.sound.preset,result.sound.bass,result.sound.treble],['flat',0,0]);
});
