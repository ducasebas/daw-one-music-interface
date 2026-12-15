import {test,expect} from '@playwright/test';
// 3.29.2 (owner, 15 December 2026): "Header en footer nog groter en dikkere lijnen, en swipen over de hele breedte
// beschikbaar maken ... Zoeken voelt soms haperig."
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800}});
const nav=(page,name)=>page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name,exact:true});
test('header and player bar are taller with thicker lines and still fit the panel width',async({page})=>{
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});
 await nav(page,'My music').click();await page.waitForTimeout(600);
 const m=await page.evaluate(()=>{const h=document.querySelector('.m2-header'),f=document.querySelector('.m2-player'),icon=h.querySelector('nav svg.tb-icon');
  return {head:h.getBoundingClientRect().height,foot:f.getBoundingClientRect().height,right:f.getBoundingClientRect().right,headWidth:h.scrollWidth,doc:document.documentElement.scrollWidth,
   stroke:parseFloat(getComputedStyle(icon).strokeWidth),footStroke:parseFloat(getComputedStyle(f.querySelector('svg.tb-icon')).strokeWidth),line:parseFloat(getComputedStyle(f).borderTopWidth),play:f.querySelector('.m2-play').getBoundingClientRect().width};});
 expect(m.head).toBe(124);expect(m.foot).toBe(196);expect(m.play).toBe(128);
 expect(m.stroke).toBeGreaterThanOrEqual(2.4);expect(m.footStroke).toBeGreaterThanOrEqual(2.4);expect(m.line).toBeGreaterThanOrEqual(3);
 expect(m.right).toBeLessThanOrEqual(1256);expect(m.headWidth).toBeLessThanOrEqual(1280);expect(m.doc).toBe(1280);
 await page.screenshot({path:'test-results/bars-3-29-2.png'});
});
test('on Settings the hidden player bar comes back with a swipe anywhere along the bottom edge',async({page})=>{
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Settings'}).first().click();
 const shell=page.locator('main.music2');await expect(shell).toHaveAttribute('data-footer','hidden');
 await page.getByText('Audio & DSP',{exact:true}).first().click();
 const pull=await page.getByRole('button',{name:'Show player controls'}).boundingBox();expect(pull.width).toBeGreaterThanOrEqual(1270);expect(pull.height).toBeLessThanOrEqual(56);
 const save=await page.locator('.hub-savebar').boundingBox();expect(save.y+save.height).toBeLessThanOrEqual(pull.y+2);
 await page.screenshot({path:'test-results/settings-full-width-pull.png'});
 await page.mouse.move(1150,782);await page.mouse.down();await page.mouse.move(1150,700,{steps:6});await page.mouse.move(1150,620,{steps:6});await page.mouse.up();
 await expect(shell).toHaveAttribute('data-footer','shown');await expect(page.locator('.m2-player')).toBeInViewport();
});
test('keyboard letters are larger and Now Playing appears once on the Settings overview',async({page})=>{
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Settings'}).first().click();await expect(page.locator('.settings-overview')).toBeVisible();
 await expect(page.locator('.hub-back').first()).toContainText('Now Playing');await expect(page.locator('.m2-settings-return')).toBeHidden();
 expect(parseFloat(await page.locator('.hub-back').first().evaluate(e=>getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(22);
 await page.getByText('Audio & DSP',{exact:true}).first().click();const back=page.getByRole('button',{name:'Open Now Playing',exact:true});await expect(back).toBeVisible();
 expect(parseFloat(await back.evaluate(e=>getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(22);
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});await nav(page,'Search').click();
 const key=page.getByRole('dialog',{name:'Touch keyboard',exact:true}).locator('.tk-panel button.tk-key').filter({hasText:/^q$/}).first();await expect(key).toBeVisible();
 expect(parseFloat(await key.evaluate(e=>getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(34);
 await page.screenshot({path:'test-results/keyboard-3-29-2.png'});
});
test('the visualizer button cycles spectrum and meters; Smooth graphics shows the light bars',async({page})=>{
 await page.route('**/api/audio?*',r=>r.fulfill({json:{configured:true,enabled:true,status:'idle',measurement:null,matchesSelected:true}}));
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});
 const viz=page.getByRole('button',{name:'Switch visualizer',exact:true});await viz.click();
 await expect(page.locator('.m2-playing .audio-spectrum')).toBeVisible();await expect(page.locator('.audio-light-bars')).toHaveCount(0);
 await page.goto(url+'&profile=pi3');await page.locator('.startup-screen').waitFor({state:'hidden'});
 await expect(page.locator('.m2-playing .audio-light-bars span')).toHaveCount(12);await expect(page.locator('.m2-playing .audio-spectrum')).toHaveCount(0);
 await viz.click();await expect(page.locator('.audio-light-bars')).toHaveCount(0);await viz.click();
});
async function prefs(page,patch){const token=(await(await page.request.get('/api/updates')).json()).controlToken;const p=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers:{'X-TuneBox-Control':token},data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,...patch}}}});}
for(const look of ['clean','widgets'])test(`Now Playing (${look}) keeps the same gap below the taller header and no pull covers its content`,async({page})=>{
 // Owner, 15 December 2026: "uitlijning van now playing is niet helemaal correct".
 await page.goto(url);await prefs(page,{nowPlayingLook:look,widgets:['clock','upnext','source'],startupAnimation:'off'});
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});await page.waitForTimeout(800);
 await page.screenshot({path:`test-results/now-playing-align-${look}.png`});
 const m=await page.evaluate(()=>{const r=s=>{const e=document.querySelector(s);return e?e.getBoundingClientRect():null;};
  const pulls=[...document.querySelectorAll('[class*="pull"]')].map(e=>e.getBoundingClientRect()).filter(b=>b.width>0&&b.height>0);
  const content=[...document.querySelectorAll('.m2-playing .m2-track, .m2-playing .m2-cover, .m2-playing [class*="source"], .m2-playing .source-chip')].map(e=>e.getBoundingClientRect()).filter(b=>b.width>0);
  return {head:r('.m2-header').bottom,playing:r('.m2-playing').top,pulls:pulls.map(b=>[b.left,b.top,b.right,b.bottom]),content:content.map(b=>[b.left,b.top,b.right,b.bottom])};});
 expect(m.playing-m.head).toBeGreaterThanOrEqual(20);expect(m.playing-m.head).toBeLessThanOrEqual(24);
 for(const p of m.pulls)for(const c of m.content){const overlap=p[0]<c[2]-1&&c[0]<p[2]-1&&p[1]<c[3]-1&&c[1]<p[3]-1;expect(overlap,JSON.stringify({p,c})).toBe(false);}
 await prefs(page,{nowPlayingLook:'widgets'});
});
