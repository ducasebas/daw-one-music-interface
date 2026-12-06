import test from 'node:test';
import assert from 'node:assert/strict';
import {soundCurve,dspPreset,resetDspControls} from '../shared/dsp-settings.js';
import {dspController} from '../deploy/manager/dsp.mjs';

const frequencies=[20,32,50,80,125,200,315,500,800,1250,2000,3150,5000,8000,16000];
function fixture(gain=-9){
 const controls=frequencies.map((hz,i)=>({id:i+2,name:String(hz).padStart(5,'0')+' Hz',type:'INTEGER',min:-15,max:15,value:0}));
 controls.push(...['Left','Right'].map((side,i)=>({id:23+i,name:'Channel '+side+' Gain',type:'INTEGER',min:-110,max:0,value:gain})),{id:22,name:'Equalizer',type:'ENUMERATED',min:0,max:1,value:0,options:[{value:0,label:'On'},{value:1,label:'Off'}]});
 const calls=[],values=new Map(controls.map(c=>[c.id,c.value]));
 const raw=()=>controls.map(c=>`numid=${c.id},iface=MIXER,name='${c.name}'\n ; type=${c.type},access=rw------,values=1,${c.type==='ENUMERATED'?"items=2\n ; Item #0 'On'\n ; Item #1 'Off'":`min=${c.min},max=${c.max}`}\n : values=${values.get(c.id)}\n`).join('');
 const dsp=dspController({statePath:'/tmp/tunebox-no-standby-tone-test-'+process.pid,run:async(_program,args)=>{
  if(args.includes('contents'))return raw();
  const at=args.indexOf('cset'),id=Number(args[at+1].replace('numid=','')),value=Number(args[at+2]);
  assert.ok(controls.some(c=>c.id===id),'Tone changes must never write the master Digital Volume or any unrelated control');
  calls.push({id,value});values.set(id,value);return '';
 }});
 return {controls,calls,values,dsp};
}
test('ordinary tone controls keep the saved amplifier level across bass, treble, loudness and repeated resets',async()=>{
 const f=fixture();
 for(const sound of [{preset:'warm',bass:4},{preset:'warm',bass:6,treble:6,loudness:true},{preset:'flat',bass:0},{preset:'soft',bass:3},{preset:'flat',bass:-6,treble:6},{preset:'warm'}]){
  const before=await f.dsp.get(),curve=soundCurve(before.controls,sound);
  assert.ok(curve.filter(c=>frequencies.some(hz=>c.name===String(hz).padStart(5,'0')+' Hz')).every(c=>c.value<=0),'Use relative tone balance without broad positive boosts');
  const changes=curve.filter(c=>c.value!==before.controls.find(v=>v.id===c.id).value).map(({id,value})=>({id,value}));
  await f.dsp.set(changes);
  assert.equal(f.values.get(23),-9);assert.equal(f.values.get(24),-9);
 }
 assert.equal(f.calls.some(c=>c.id===23||c.id===24),false,'No accumulated headroom reduction or automatic gain increase');
});
test('relative bass still changes by the requested amount while channel balance stays independent',()=>{
 const f=fixture();f.controls.find(c=>c.id===24).value=-12;
 const plain=soundCurve(f.controls,{preset:'warm'}),bass=soundCurve(f.controls,{preset:'warm',bass:4});
 const balance=list=>list.find(c=>c.name==='00080 Hz').value-list.find(c=>c.name==='00800 Hz').value;
 assert.equal(balance(bass)-balance(plain),4);
 assert.equal(bass.find(c=>c.id===23).value,-9);assert.equal(bass.find(c=>c.id===24).value,-12);
});
test('the device-reported minus 33 dB is retained; no update or tone change suddenly restores loudness',async()=>{
 const f=fixture(-33);
 for(const sound of [{preset:'flat',bass:4},{preset:'flat'},{preset:'warm',treble:3,loudness:true}]){
  const before=await f.dsp.get(),curve=soundCurve(before.controls,sound);
  await f.dsp.set(curve.filter(c=>c.value!==before.controls.find(v=>v.id===c.id).value).map(({id,value})=>({id,value})));
  assert.equal(f.values.get(23),-33);assert.equal(f.values.get(24),-33);
 }
});
test('presets and Restore defaults reset tone rather than raising the established channel levels',()=>{
 const f=fixture(-33);
 for(const controls of [f.controls,f.controls.map(c=>({...c,options:undefined}))]){
  const reset=resetDspControls(controls);
  assert.equal(reset.find(c=>c.id===23).value,-33);assert.equal(reset.find(c=>c.id===24).value,-33);
 }
 for(const preset of ['flat','soft','warm']){
  const curve=dspPreset(f.controls,preset);
  assert.equal(curve.find(c=>c.id===23).value,-33);assert.equal(curve.find(c=>c.id===24).value,-33);
 }
});
