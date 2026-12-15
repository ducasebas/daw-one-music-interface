import {test,expect} from '@playwright/test';
// 3.29.4 (owner, 15 December 2026): "bij wisselen van modus op now playing animeer de elementen op het scherm als ze
// verplaatst worden, en de pijl op header en footer bewegen niet mee met in en uitklappen. Maak er meer een geheel van",
// and "Nu is dat paarse kader weer niet uitgelijnd met de album art".
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
async function prefs(page,patch){const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',...patch}}}});}
const top=(page,s)=>page.evaluate(s=>{const e=document.querySelector(s);return e?e.getBoundingClientRect().top:null;},s);
async function open(page,patch){await page.route('**/api/audio?*',r=>r.fulfill({json:{configured:true,enabled:true,status:'idle',measurement:null,matchesSelected:true}}));
 await page.goto(url);await prefs(page,patch);await page.request.post('/api/scenario',{data:{name:'Playback'}});await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});await page.waitForTimeout(600);}
test.afterEach(async({page})=>prefs(page,{}));
test('the Retro ride panel lines up with the album art',async({page})=>{
 await open(page,{graphicsMode:'full',nowPlayingEffects:true,nowPlayingLook:'clean'});await expect(page.locator('.visual-effects canvas')).toBeVisible();
 const m=await page.evaluate(()=>{const c=document.querySelector('.m2-playing>.m2-cover').getBoundingClientRect(),t=document.querySelector('.m2-playing>.m2-track').getBoundingClientRect(),a=document.querySelector('.m2-playing>aside').getBoundingClientRect();return {c:[c.top,c.bottom],t:[t.top,t.bottom],a:a.top};});
 expect(Math.abs(m.c[0]-m.t[0])).toBeLessThanOrEqual(1);expect(Math.abs(m.c[1]-m.t[1])).toBeLessThanOrEqual(1);expect(m.a).toBeGreaterThan(m.t[1]);
 await page.screenshot({path:'test-results/retro-aligned-3-29-4.png'});
});
test('the header arrow rides along with the header instead of jumping',async({page})=>{
 await open(page,{nowPlayingLook:'clean'});
 const start=await top(page,'.m2-header-pull');await page.getByRole('button',{name:'Hide menu',exact:true}).click();await page.waitForTimeout(150);
 const mid=await top(page,'.m2-header-pull');await page.waitForTimeout(900);const end=await top(page,'.m2-header-pull');
 expect(start).toBe(106);expect(end).toBe(12);expect(mid).toBeLessThan(start-5);expect(mid).toBeGreaterThan(end+5);
});
test('the player-bar arrow glides between its two places without a jump at the end',async({page})=>{
 await open(page,{nowPlayingLook:'clean',footerAutoHide:30});
 const hideTop=await top(page,'.m2-footer-hide');await page.getByRole('button',{name:'Hide player controls',exact:true}).click();await page.waitForTimeout(120);
 const mid=await top(page,'.m2-footer-pull>.m2-edge-pull');await page.waitForTimeout(900);const rest=await top(page,'.m2-footer-pull>.m2-edge-pull');await page.waitForTimeout(600);
 expect(await top(page,'.m2-footer-pull>.m2-edge-pull')).toBe(rest);expect(mid).toBeGreaterThan(hideTop-4);expect(mid).toBeLessThan(rest-20);
 await page.getByRole('button',{name:'Show player controls',exact:true}).click();await page.waitForTimeout(120);const back=await top(page,'.m2-footer-hide');await page.waitForTimeout(900);
 expect(back).toBeGreaterThan(hideTop+20);expect(await top(page,'.m2-footer-hide')).toBe(hideTop);
});
test('switching the visualizer glides the cover and text to their new place',async({page})=>{
 await open(page,{nowPlayingLook:'clean',visualizer:'off'});
 await page.waitForTimeout(1200);// the layout that settles right after a start does not glide
 const before=await page.locator('.m2-playing>.m2-cover').boundingBox();await page.getByRole('button',{name:'Switch visualizer',exact:true}).click();await page.waitForTimeout(60);
 const mid=await page.locator('.m2-playing>.m2-cover').boundingBox();await page.waitForTimeout(800);const after=await page.locator('.m2-playing>.m2-cover').boundingBox();
 expect(after.width).toBeLessThan(before.width-20);expect(mid.width).toBeGreaterThan(after.width+3);
 expect(await page.locator('.m2-playing>.m2-track').evaluate(e=>e.getAnimations().length)).toBe(0);
});
test.describe('reduced motion',()=>{test.use({reducedMotion:'reduce'});
 test('nothing glides with reduced motion',async({page})=>{
  await open(page,{nowPlayingLook:'clean',visualizer:'off'});await page.getByRole('button',{name:'Switch visualizer',exact:true}).click();
  expect(await page.locator('.m2-playing>.m2-cover').evaluate(e=>e.getAnimations().length)).toBe(0);
  const start=await top(page,'.m2-header-pull');await page.getByRole('button',{name:'Hide menu',exact:true}).click();await page.waitForTimeout(80);expect(await top(page,'.m2-header-pull')).toBe(12);expect(start).toBe(106);
 });
});
test('queue numbers, times and the remove cross are readable on the wall panel',async({page})=>{
 await open(page,{});await page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name:'Queue',exact:true}).click();
 const row=page.locator('.m2-queue-row').nth(1);await expect(row).toBeVisible();
 expect(parseFloat(await row.locator('>span').first().evaluate(e=>getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(18);
 expect(parseFloat(await row.locator('>span').last().evaluate(e=>getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(18);
 const remove=await row.getByRole('button',{name:/^Remove /}).evaluate(e=>({width:e.offsetWidth,height:e.offsetHeight}));expect(remove.width).toBeGreaterThanOrEqual(56);expect(remove.height).toBeGreaterThanOrEqual(56);
});
