import test from 'node:test';
import assert from 'node:assert/strict';
test('3.17.6: Now Playing is clean by default; the widget look is an explicit choice',async()=>{
 const {settings}=await import('../shared/settings.js');
 assert.equal(settings({}).nowPlayingLook,'clean');assert.equal(settings({nowPlayingLook:'widgets'}).nowPlayingLook,'widgets');assert.equal(settings({nowPlayingLook:'x'}).nowPlayingLook,'clean');
});
test('3.29.2: the light visualizer follows Smooth graphics and a stored light choice means the spectrum view',async()=>{
 const {shownVisualizer}=await import('../shared/settings.js');
 assert.equal(shownVisualizer('spectrum',false),'spectrum');assert.equal(shownVisualizer('light',false),'spectrum');
 assert.equal(shownVisualizer('spectrum',true),'light');assert.equal(shownVisualizer('light',true),'light');
 assert.equal(shownVisualizer('meters',true),'meters');assert.equal(shownVisualizer('off',true),'off');assert.equal(shownVisualizer(undefined),'off');
});
test('3.29.2: a manual Warm sound reports the same level drop as the warm voicing, and an EQ that is off reports none',async()=>{
 const {curveLevelDrop,voicingLevelDrop}=await import('../shared/dsp-loudness.js');const {dspPreset}=await import('../shared/dsp-settings.js');
 const hz=[25,40,63,100,160,250,400,630,1000,1600,2500,4000,6300,10000,16000];
 const controls=[{name:'Equalizer',type:'BOOLEAN',value:1},...hz.map((f,i)=>({id:i+1,name:'EQ '+String(f).padStart(5,'0')+' Hz',min:-10,max:10,value:0}))];
 const warm=dspPreset(controls,'warm'),soft=dspPreset(controls,'soft');
 assert.equal(curveLevelDrop(controls),0);assert.equal(curveLevelDrop(warm),voicingLevelDrop('warm',1));assert.ok(curveLevelDrop(warm)>1);
 assert.equal(curveLevelDrop(soft),3);
 assert.equal(curveLevelDrop(warm.map(c=>c.name==='Equalizer'?{...c,value:0}:c)),0);
 assert.equal(curveLevelDrop(null),0);assert.equal(curveLevelDrop([]),0);
});
