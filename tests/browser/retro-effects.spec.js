import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from './settings-helpers.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
async function effectsSetting(page,on){
 await chooseSettingsSection(page,'Now Playing',{open:true});const box=page.getByLabel('Visual effects on Now Playing',{exact:true});if(on)await box.check();else await box.uncheck();
 await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved="true"]')).toBeVisible();await page.getByRole('button',{name:'Open Now Playing',exact:true}).click();
}
async function setup(page,prefs={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',graphicsMode:'full',nowPlayingEffects:true,footerAutoHide:0,headerAutoHide:false,...prefs}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});await page.goto(url);await expect(page.locator('.visual-effects canvas')).toBeVisible();
}
async function pcm(page){let reads=0;await page.route('**/api/audio?watch=1*',r=>{reads++;return r.fulfill({json:{enabled:true,configured:true,status:'pcm',source:'squeezelite-pcm',matchesSelected:true,measurement:{capturedAt:Date.now(),bandsDb:Array.from({length:32},(_,i)=>i<9?(reads%5===0?-8:-40):-45),channels:[{rmsDb:-15,peakDb:-5},{rmsDb:-15,peakDb:-5}]}}});});return ()=>reads;}

test('a colourful bounded retro scene stays inside Now Playing with normal controls and a free off switch',async({page})=>{
 await pcm(page);await setup(page,{visualizer:'spectrum'});const c=page.locator('.visual-effects canvas');await expect(c).toHaveAttribute('data-running','true');
 const canvas=await c.boundingBox();expect(canvas.x).toBe(0);expect(canvas.y).toBe(0);expect(canvas.width).toBe(1280);expect(canvas.height).toBe(800);
 const pixels=await c.evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let dark=0,n=0;for(let i=0;i<d.length;i+=64){n++;if(d[i]<20&&d[i+1]<20&&d[i+2]<20)dark++;}return {width:c.width,height:c.height,dark:dark/n};});expect(pixels.width).toBeLessThanOrEqual(960);expect(pixels.height).toBeLessThanOrEqual(600);expect(pixels.dark).toBeLessThan(.05);
 await expect(page.locator('.m2-track .track-title').first()).toBeVisible();await expect(page.locator('.m2-playing .real-audio')).toHaveCount(0);await expect(page.getByRole('button',{name:'Switch visualizer',exact:true})).toHaveCount(0);
 await expect(page.locator('.visual-effects-label')).toContainText('BPM',{timeout:15000});await page.screenshot({path:test.info().outputPath('retro-now-playing.png')});
 // 3.30.1: Now Playing has no effects button any more; the switch lives in Settings → Now Playing.
 await expect(page.getByRole('button',{name:'Visual effects',exact:true})).toHaveCount(0);await effectsSetting(page,false);await expect(page.locator('.visual-effects')).toHaveCount(0);await expect(page.getByRole('button',{name:'Switch visualizer',exact:true})).toBeVisible();
});
test('pause stops canvas work and the PCM lease; resume starts fresh without disabling volume',async({page})=>{
 const reads=await pcm(page);await setup(page);const canvas=page.locator('.visual-effects canvas');await expect(canvas).toHaveAttribute('data-running','true');
 await page.request.post('/api/event',{data:{type:'pause'}});await expect(canvas).toHaveAttribute('data-running','false');const n=reads(),first=await canvas.evaluate(c=>c.toDataURL());await page.waitForTimeout(500);expect(await canvas.evaluate(c=>c.toDataURL())).toBe(first);expect(reads()).toBeLessThanOrEqual(n+1);
 await expect(page.locator('.m2-player').getByRole('button',{name:'Volume down',exact:true})).toBeEnabled();await page.request.post('/api/event',{data:{type:'play'}});await expect(canvas).toHaveAttribute('data-running','true');
 // Recreating a renderer with an already-sized canvas must initialise its sky
 // and geometry too. A running timer alone cannot prove that the road moves.
 const road=()=>canvas.evaluate(c=>{const d=c.getContext('2d').getImageData(c.width*.4,c.height*.6,c.width*.5,c.height*.3).data;let hash=2166136261;for(let i=0;i<d.length;i+=32)hash=Math.imul(hash^d[i],16777619);return hash;});
 await page.waitForTimeout(200);const resumed=await road();await expect.poll(road).not.toBe(resumed);
});
test('disabled audio gives a calm original scene and never enables measurement or writes DSP',async({page})=>{
 const writes=[];page.on('request',r=>{if(r.method()==='POST'&&/\/api\/(audio\/settings|device)/.test(r.url()))writes.push(r.postDataJSON());});
 await page.route('**/api/audio?watch=1*',r=>r.fulfill({json:{enabled:false,configured:true,suspended:true,status:'disabled',measurement:null}}));await setup(page);
 await expect(page.locator('.visual-effects-label')).toContainText('Calm animation');await expect(page.locator('.visual-effects-label')).not.toContainText('BPM');await page.waitForTimeout(300);expect(writes.filter(w=>w?.command?.startsWith('dsp')||w?.enabled===true)).toEqual([]);
});
test('reduced motion is a static lit scene and resizes without a black canvas or audio work',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});const reads=await pcm(page);await setup(page);const canvas=page.locator('.visual-effects canvas');await expect(canvas).toHaveAttribute('data-running','false');expect(reads()).toBe(0);
 const one=await canvas.evaluate(c=>c.toDataURL());await page.waitForTimeout(300);expect(await canvas.evaluate(c=>c.toDataURL())).toBe(one);
 await page.setViewportSize({width:1280,height:850});await expect.poll(()=>canvas.evaluate(c=>{const d=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;return d[0]+d[1]+d[2];})).toBeGreaterThan(30);
});
test('animation work stops outside Now Playing and while screen rest is active',async({page})=>{
 const reads=await pcm(page);await setup(page);await page.locator('.m2-header').getByRole('button',{name:'Settings',exact:true}).click();await expect(page.locator('.visual-effects')).toHaveCount(0);const n=reads();await page.waitForTimeout(300);expect(reads()).toBeLessThanOrEqual(n+1);
 await page.getByRole('button',{name:'Now Playing',exact:true}).first().click();await expect(page.locator('.visual-effects canvas')).toHaveAttribute('data-running','true');await page.locator('.m2-header').getByRole('button',{name:'Screen rest',exact:true}).click();await expect(page.locator('.visual-effects canvas')).toHaveAttribute('data-running','false');
});

test('the animation presents measured frames through the saved meter timing correction',async({page})=>{
 await page.addInitScript(()=>{
  window.retroArrivals={};window.retroDelays=[];const original=fetch;
  window.fetch=async(...args)=>{const response=await original(...args);if(String(args[0]).includes('/api/audio?watch=1'))response.clone().json().then(v=>{if(v.measurement)window.retroArrivals[v.measurement.capturedAt]=performance.now();});return response;};
  new MutationObserver(records=>{for(const r of records){if(!r.target.matches?.('.visual-effects canvas'))continue;const at=r.target.dataset.capturedAt;if(at&&window.retroArrivals[at]!==undefined)window.retroDelays.push(performance.now()-window.retroArrivals[at]);}}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-captured-at']});
 });
 await pcm(page);await setup(page,{timing:{screenDelayMs:400,visualizerTrimMs:100}});await expect.poll(()=>page.evaluate(()=>window.retroDelays.length)).toBeGreaterThanOrEqual(5);
 const delays=await page.evaluate(()=>window.retroDelays.slice(-5));expect(Math.min(...delays)).toBeGreaterThanOrEqual(450);expect(Math.max(...delays)).toBeLessThan(1000);
});
