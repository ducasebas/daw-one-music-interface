import {test,expect} from '@playwright/test';import {chooseSkin} from './skin-helpers.js';
const measurement={channels:[{rmsDb:-9.03,peakDb:-6.02,clippedSamples:0},{rmsDb:-96,peakDb:-96,clippedSamples:0}],bandsDb:Array.from({length:32},(_,i)=>i===16?-12:-72),sampleRate:44100,windowFrames:4096,windowMs:92.88,silent:false,capturedAt:Date.now(),sourceUpdatedAt:Date.now(),processingMs:1};
async function measured(page){await page.request.post('/api/scenario',{data:{name:'Cold boot'}});let enabled=true,status='pcm';await page.route('**/api/audio?watch=1*',r=>r.fulfill({json:{enabled,configured:true,source:'squeezelite-pcm',simulated:false,playerId:'02:00:00:00:00:01',matchesSelected:false,status:enabled?status:'disabled',measurement:enabled&&['pcm','silence'].includes(status)?measurement:null}}));await page.route('**/api/audio/settings',r=>{enabled=r.request().postDataJSON().enabled;return r.fulfill({json:{enabled,configured:true}});});await page.goto('/?gui=2&product=1');return {status:value=>status=value};}
test('real PCM UI shows measured spectrum and dBFS in all skins without simulated levels',async({page})=>{
 await measured(page);await page.getByRole('button',{name:"Open Now Playing",exact:true}).click();await page.getByRole('button',{name:"Switch visualizer",exact:true}).click();await expect(page.getByRole('img',{name:"Light bars · 12 bands",exact:true})).toBeVisible();await expect(page.locator('.audio-light-bars span')).toHaveCount(12);await page.getByRole('button',{name:"Switch visualizer",exact:true}).click();await expect(page.getByRole('img',{name:"Audio spectrum · 32 bands",exact:true})).toBeVisible();await expect(page.locator('.audio-readouts')).toHaveCount(0);await expect(page.locator('.audio-frequencies')).toContainText('20 Hz');
 for(const skin of ['reference-dark','minimal-dark','warm-bronze','champagne-gold','cinematic','nerd-mode']){await chooseSkin(page,skin);await expect(page.getByRole('img',{name:"Audio spectrum · 32 bands",exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBe(400);expect(await page.locator('.m2-content').evaluate(e=>e.scrollHeight<=e.clientHeight+1)).toBe(true);}
 await page.getByRole('button',{name:"Switch visualizer",exact:true}).click();await expect(page.getByRole('img',{name:"Left peak level -6.0 dBFS",exact:true})).toBeVisible();await page.reload();await page.getByRole('button',{name:"Open Now Playing",exact:true}).click();await expect(page.getByRole('img',{name:"Left peak level -6.0 dBFS",exact:true})).toBeVisible();
});
test('measurement master switch, bands and unavailable source are explicit and fit',async({page})=>{
 const source=await measured(page);await page.getByRole('button',{name:"Settings",exact:true}).click();await page.getByLabel('Settings page',{exact:true}).selectOption('14');await expect(page.getByLabel("Enable audio analysis",{exact:true})).toBeChecked();await page.getByLabel("Visualizer view",{exact:true}).selectOption('spectrum');await page.getByLabel("Spectrum bands",{exact:true}).selectOption('16');await expect(page.getByRole('img',{name:"Audio spectrum · 16 bands",exact:true})).toBeVisible();expect(await page.locator('.audio-settings').evaluate(e=>e.scrollHeight<=e.clientHeight+1)).toBe(true);expect((await page.getByLabel("Enable audio analysis",{exact:true}).locator('..').boundingBox()).height).toBeGreaterThanOrEqual(44);await page.screenshot({path:'test-results/audio-settings.png'});
 await page.getByLabel("Enable audio analysis",{exact:true}).uncheck();// Switched off by the owner: no reminder message, simply no meters.
 await expect(page.getByText("Audio analysis is off",{exact:true})).toHaveCount(0);await expect(page.locator('.audio-spectrum')).toHaveCount(0);await page.getByLabel("Enable audio analysis",{exact:true}).check();source.status('stale');await expect(page.getByText("PCM export is stale · readings unavailable",{exact:true})).toBeVisible();await expect(page.locator('.audio-spectrum')).toHaveCount(0);
});
test('offline audio clears measured values and disables the master switch',async({page})=>{
 await measured(page);await page.getByRole('button',{name:"Settings",exact:true}).click();await page.getByLabel('Settings page',{exact:true}).selectOption('14');await expect(page.locator('.audio-spectrum')).toBeVisible();await page.unroute('**/api/audio?watch=1*');await page.route('**/api/audio?watch=1*',r=>r.abort());await expect(page.getByText("Backend offline · readings unavailable",{exact:true})).toBeVisible();await expect(page.getByLabel("Enable audio analysis",{exact:true})).toBeDisabled();await expect(page.locator('.audio-spectrum')).toHaveCount(0);
});
test('peak meters print an analogue dB scale with a red zone, and the needle points at the measured level',async({page})=>{
 await measured(page);await page.getByRole('button',{name:"Open Now Playing",exact:true}).click();
 const switcher=page.getByRole('button',{name:"Switch visualizer",exact:true});await switcher.click();await switcher.click();await switcher.click();
 const dial=page.getByRole('img',{name:"Left peak level -6.0 dBFS",exact:true});await expect(dial).toBeVisible();
 expect(await dial.locator('.meter-label').allTextContents()).toEqual(['−60','−40','−20','−10','0']);
 await expect(dial.locator('.meter-hot.meter-arc')).toHaveCount(1);await expect(dial).toHaveAttribute('data-scale','dBFS');
 // −6 dBFS sits at 48° on a −60…0 dB sweep of 120°.
 await expect.poll(()=>dial.locator('.meter-needle').evaluate(e=>Number(getComputedStyle(e).getPropertyValue('--level')))).toBeCloseTo(.9,2);
 await page.screenshot({path:'test-results/meter-scale.png'});
});
test('3.28.4: light bars ask the server for the light analysis and show twelve moving bars from the real measurement',async({page})=>{
 const urls=[];page.on('request',r=>{if(r.url().includes('/api/audio?watch=1'))urls.push(r.url());});
 await measured(page);await page.getByRole('button',{name:"Open Now Playing",exact:true}).click();await page.getByRole('button',{name:"Switch visualizer",exact:true}).click();
 const bars=page.locator('.audio-light-bars span');await expect(bars).toHaveCount(12);
 await expect.poll(()=>urls.some(u=>u.includes('light=1'))).toBe(true);
 // Band 16 of 32 carries −12 dB; it lands in light bar 6 (slice 16–18), which therefore stands highest.
 await expect.poll(async()=>{const levels=await bars.evaluateAll(n=>n.map(e=>Number(getComputedStyle(e).getPropertyValue('--level'))||0));return levels.indexOf(Math.max(...levels));}).toBe(6);
});
