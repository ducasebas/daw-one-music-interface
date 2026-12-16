import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from './settings-helpers.js';
// 3.29.6 (owner, 15 December 2026): "kunnen we nog een visualizer bedenken nu we het tempo goed hebben?" → "Allevier".
// 3.29.7 (owner): "light organ mag weg, is heel lelijk" and "de beat is niet altijd 4 wartsmaat".
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
test.afterEach(async({page})=>{await page.unrouteAll({behavior:'wait'});const token=(await(await page.request.get('/api/updates')).json()).controlToken;await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});});
async function setup(page,prefs={},{audio=true,bpm=120,meter=4}={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',graphicsMode:'full',footerAutoHide:0,headerAutoHide:false,nowPlayingLook:'clean',...prefs}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 const state=await(await page.request.get('/api/state')).json(),track=state.playback.queue[state.playback.index];
 const key=JSON.stringify([track.mediaKey||track.id||'',track.title||'',track.artist||'']);
 // A song played before starts locked at its remembered tempo; count the per-beat animations by look.
 await page.addInitScript(([key,bpm])=>{try{localStorage.setItem('tunebox.tempo.v1',JSON.stringify([[key,bpm]]));}catch{}
  window.__beatAnimations={};const original=Element.prototype.animate;
  Element.prototype.animate=function(...args){const look=this.closest?.('.beat-rings,.beat-count,.beat-glow')?.className;if(look)window.__beatAnimations[look]=(window.__beatAnimations[look]||0)+1;return original.apply(this,args);};},[key,bpm]);
 // A kick at the start of every beat, louder on beat one of a bar of `meter` beats (3.29.7: not always four).
 const period=60000/bpm;
 await page.route('**/api/audio?watch=1*',r=>{const now=Date.now(),beat=Math.floor(now/period),onset=now%period<period*.3,kick=!onset?-40:beat%meter===0?-12:-22;
  return audio?r.fulfill({json:{enabled:true,configured:true,status:'pcm',source:'squeezelite-pcm',matchesSelected:true,measurement:{capturedAt:now,bandsDb:Array.from({length:32},(_,i)=>i<9?kick:i<22?-24:-30),channels:[{rmsDb:-15,peakDb:-5},{rmsDb:-15,peakDb:-5}]}}})
   :r.fulfill({json:{enabled:false,configured:true,status:'disabled',measurement:null}});});
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});
}
const counts=page=>page.evaluate(()=>window.__beatAnimations);
test('pulse ring, count lights and breathing light follow the locked tempo',async({page})=>{
 await setup(page);
 const count=page.locator('.beat-count');await expect(count).toBeVisible();await expect(count).toHaveAttribute('data-live','true',{timeout:10000});
 await expect(count.locator('small')).toHaveText('120 BPM');
 await expect.poll(()=>count.getAttribute('data-count'),{timeout:20000}).toMatch(/^[1-4]$/);await expect(count).toHaveAttribute('data-meter','4');
 await expect.poll(async()=>Object.keys(await counts(page)).sort().join(),{timeout:10000}).toBe('beat-count,beat-glow,beat-rings');
 // The ring sits exactly over the cover.
 const ring=await page.locator('.beat-rings').boundingBox(),cover=await page.locator('.m2-playing>:is(.m2-cover,.real-artwork)').first().boundingBox();
 for(const k of ['x','y','width','height'])expect(Math.abs(ring[k]-cover[k])).toBeLessThanOrEqual(1);
 // The breathing light covers Now Playing with a soft margin, without moving it.
 const glow=await page.locator('.beat-glow').boundingBox(),playing=await page.locator('.m2-playing').boundingBox();
 expect(Math.abs(glow.x-(playing.x-24))).toBeLessThanOrEqual(1);expect(Math.abs(glow.y-(playing.y-40))).toBeLessThanOrEqual(1);expect(Math.abs(glow.width-(playing.width+48))).toBeLessThanOrEqual(1);
 // The count lights take no room: they sit between the two times under the progress bar.
 const lights=await count.boundingBox(),times=await page.locator('.m2-times').boundingBox();
 expect(Math.abs((lights.y+lights.height/2)-(times.y+times.height/2))).toBeLessThanOrEqual(6);
 // Rings and glow layers fill their box (a shared rule for small <i> dots must not shrink them).
 for(const sel of ['.beat-rings>i','.beat-glow>i'])expect(await page.locator(sel).first().evaluate(e=>e.offsetWidth)).toBeGreaterThan(300);
 await page.waitForTimeout(600);await page.screenshot({path:'test-results/beat-looks-3-29-7.png'});
});
test('a waltz is counted in three and the light organ is gone',async({page})=>{
 await setup(page,{visualizer:'organ'},{meter:3});
 const count=page.locator('.beat-count');await expect(count).toHaveAttribute('data-live','true',{timeout:10000});
 await expect.poll(()=>count.getAttribute('data-meter'),{timeout:25000}).toBe('3');
 await expect(count.locator('i').nth(3)).toBeHidden();
 await expect.poll(()=>count.getAttribute('data-count'),{timeout:5000}).toMatch(/^[1-3]$/);
 await page.screenshot({path:'test-results/beat-waltz-3-29-7.png'});
 // A stored light organ choice reads as off: the visualizer toggle starts again at Spectrum.
 await expect(page.locator('.light-organ')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Switch visualizer',exact:true})).toHaveAttribute('aria-pressed','false');
});
const frames=async page=>{await page.evaluate(()=>{window.__frames=0;if(!window.__rafWrapped){window.__rafWrapped=true;const raf=window.requestAnimationFrame;window.requestAnimationFrame=f=>{window.__frames++;return raf(f);};}});await page.waitForTimeout(2500);return page.evaluate(()=>window.__frames);};
test('without the audio measurement the looks stay still and run no frame loop',async({page})=>{
 // The progress bar keeps its own frame loop while playing; the looks may add nothing on top of it.
 await setup(page,{beatPulse:false,beatCount:false,beatGlow:false},{audio:false});await page.waitForTimeout(800);const base=await frames(page);
 await setup(page,{},{audio:false});
 await expect(page.locator('.beat-rings')).toHaveCount(1);await expect(page.locator('.beat-count')).toHaveCount(0);
 await page.waitForTimeout(800);const withLooks=await frames(page);expect(await counts(page)).toEqual({});expect(withLooks).toBeLessThanOrEqual(base*1.15+8);
});
test('the Retro ride and switched-off looks leave nothing behind',async({page})=>{
 await setup(page,{nowPlayingEffects:true});await expect(page.locator('.visual-effects canvas')).toBeVisible();
 await expect(page.locator('.beat-rings, .beat-count, .beat-glow')).toHaveCount(0);
 await setup(page,{beatPulse:false,beatCount:false,beatGlow:false});await page.waitForTimeout(1500);
 await expect(page.locator('.beat-rings, .beat-count, .beat-glow, .light-organ')).toHaveCount(0);
});
test.describe('reduced motion',()=>{
 test.use({reducedMotion:'reduce'});
 test('no beat animates with reduced motion',async({page})=>{
  await setup(page);await expect(page.locator('.beat-count small')).toHaveText('120 BPM',{timeout:10000});await page.waitForTimeout(2500);
  expect(await counts(page)).toEqual({});
 });
});
test('Settings offers the three beat effects without a light organ, and saving one switches it off',async({page})=>{
 await setup(page);await chooseSettingsSection(page,'Visualizer',{open:true});
 await expect(page.getByLabel('Visualizer',{exact:true}).locator('option[value=organ]')).toHaveCount(0);
 for(const label of ['Pulse ring around the cover','Count lights under the progress bar','Breathing light in the cover colours'])await expect(page.getByLabel(label,{exact:true})).toBeChecked();
 await page.getByLabel('Pulse ring around the cover',{exact:true}).uncheck();await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();
 expect((await(await page.request.get('/api/preferences')).json()).prefs.beatPulse).toBe(false);
});
