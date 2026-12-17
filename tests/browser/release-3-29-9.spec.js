import {test,expect} from '@playwright/test';
// 3.29.9 (owner, 17 December 2026): "het swipen van header en footer is te precies, gebruik 1/3e van boven en beneden
// respectievelijk om te swipen. ook gaan de pijlen niet met dezelfde snelheid mee met de header en footer. bij search
// verdwijnt settings symbool naar rechts teveel. streep onder daw tunebox is niet uitgelijnd."
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'no-preference',hasTouch:true});
async function prefs(page,patch,language='en'){const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,language,prefs:{...p.prefs,startupAnimation:'off',...patch}}}});}
async function open(page,patch,language){await page.goto(url);await prefs(page,patch,language);await page.request.post('/api/scenario',{data:{name:'Playback'}});await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});await page.waitForTimeout(600);}
test.afterEach(async({page})=>prefs(page,{}));
async function swipe(page,x,from,to,during){const cdp=await page.context().newCDPSession(page);const touch=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 await touch('touchStart',from);let seen=null;for(let i=1;i<=8;i++){await touch('touchMove',from+(to-from)*i/8);if(i===5&&during)seen=await during();}await touch('touchEnd');await page.waitForTimeout(900);return seen;}
const box=(page,s)=>page.evaluate(s=>{const r=document.querySelector(s)?.getBoundingClientRect();return r?{top:r.top,bottom:r.bottom}:null;},s);
const shell=page=>page.locator('main.music2');
test('a swipe in the top or bottom third moves its bar, and the tab follows the finger with it',async({page})=>{
 await open(page,{nowPlayingLook:'clean',footerAutoHide:30});
 // Top third, upward, below the header: the menu bar follows the finger and its tab hangs from its line.
 const head=await swipe(page,900,240,120,async()=>({bar:await box(page,'.m2-header'),tab:await box(page,'.m2-header-pull')}));
 expect(head.bar.bottom).toBeLessThan(124-20);expect(Math.abs(head.tab.top-(head.bar.bottom-2))).toBeLessThanOrEqual(1);
 await expect(shell(page)).toHaveAttribute('data-header','hidden');
 // Bottom third, downward, above the player bar: the player bar and its tab go down together.
 const foot=await swipe(page,900,560,700,async()=>({bar:await box(page,'.m2-player'),tab:await box(page,'.m2-footer-hide')}));
 expect(foot.bar.top).toBeGreaterThan(604+20);expect(Math.abs(foot.tab.bottom-(foot.bar.top+3))).toBeLessThanOrEqual(1);
 await expect(shell(page)).toHaveAttribute('data-footer','hidden');
 // Both come back the same way.
 await swipe(page,900,150,300);await expect(shell(page)).toHaveAttribute('data-header','shown');
 await swipe(page,900,700,560);await expect(shell(page)).toHaveAttribute('data-footer','shown');
 // The middle third, a sideways swipe and a swipe the wrong way change nothing.
 await swipe(page,900,330,450);await swipe(page,700,200,205);await swipe(page,900,200,320);
 await expect(shell(page)).toHaveAttribute('data-header','shown');await expect(shell(page)).toHaveAttribute('data-footer','shown');
});
test('a tap on a bar pull slides the tab on the same curve as the bar, from the first frame',async({page})=>{
 await open(page,{nowPlayingLook:'clean',footerAutoHide:30});
 const frames=await page.evaluate(async()=>{const out=[];const bar=document.querySelector('.m2-player'),tabs=()=>[...document.querySelectorAll('.m2-footer-hide,.m2-footer-pull>.m2-edge-pull')].find(e=>getComputedStyle(e.closest('.m2-footer-pull')||e).visibility==='visible');
  document.querySelector('.m2-footer-hide').click();
  for(let i=0;i<30;i++){await new Promise(r=>requestAnimationFrame(r));out.push([bar.getBoundingClientRect().top,tabs()?.getBoundingClientRect().bottom]);}return out;});
 // While the bar slides, the visible tab stays on its line (within the 9 px the bar travels further to clear the edge).
 for(const [top,tab] of frames)expect(Math.abs(tab-Math.min(800,top+3))).toBeLessThanOrEqual(10);
 expect(frames[3][0]).toBeGreaterThan(frames[0][0]);
});
test('the line under DAW TuneBox runs exactly under the name, and the settings gear stays at the right edge',async({page})=>{
 for(const language of ['en','nl']){await open(page,{},language);
  const m=await page.evaluate(()=>{const b=document.querySelector('.m2-brand'),r=document.createRange();r.selectNodeContents(b);const text=r.getBoundingClientRect(),line=getComputedStyle(b,'::after'),box=b.getBoundingClientRect();
   const nav=document.querySelector('.music2>.m2-header>nav').getBoundingClientRect(),gear=document.querySelector('.music2>.m2-header>button:last-child').getBoundingClientRect(),header=document.querySelector('.music2>.m2-header');
   return {text:[text.left,text.right],line:[box.left+parseFloat(line.left),box.right-parseFloat(line.right)],nav:nav.left,gear:gear.right,width:header.scrollWidth};});
  expect(Math.abs(m.line[0]-m.text[0])).toBeLessThanOrEqual(1);expect(Math.abs(m.line[1]-m.text[1])).toBeLessThanOrEqual(1);expect(m.text[1]).toBeLessThan(m.nav);
  expect(m.gear).toBe(1256);expect(m.width).toBeLessThanOrEqual(1280);
  await page.locator('.music2>.m2-header nav button').nth(3).click();await page.waitForTimeout(600);
  expect(await page.evaluate(()=>document.querySelector('.music2>.m2-header>button:last-child').getBoundingClientRect().right)).toBe(1256);
 }
});
// 3.29.10 (owner, 17 December 2026: "hoe maken we het swipen nog smoother?").
test('3.29.10: a quick short flick moves a bar, and the bar then finishes faster than a slow drag',async({page})=>{
 await open(page,{nowPlayingLook:'clean',footerAutoHide:30});
 const cdp=await page.context().newCDPSession(page);const touch=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:900,y}]});
 await touch('touchStart',240);for(const y of [228,218,208,198])await touch('touchMove',y);await touch('touchEnd');
 const slide=await page.evaluate(()=>document.querySelector('.music2>.m2-header').style.transition);
 await expect(shell(page)).toHaveAttribute('data-header','hidden');expect(slide).toMatch(/transform (\d+)ms/);expect(Number(slide.match(/(\d+)ms/)[1])).toBeLessThan(700);
 await page.waitForTimeout(900);expect(await page.evaluate(()=>document.querySelector('.music2>.m2-header').style.transition)).toBe('');
});
test('3.29.10: the Retro ride dims while it pauses for a bar slide',async({page})=>{
 await open(page,{nowPlayingLook:'clean',graphicsMode:'full',nowPlayingEffects:true,footerAutoHide:30});await expect(page.locator('.visual-effects canvas')).toBeVisible();
 await page.getByRole('button',{name:'Hide player controls',exact:true}).click();await page.waitForTimeout(300);
 expect(Number(await page.locator('.visual-effects canvas').evaluate(e=>getComputedStyle(e).opacity))).toBeLessThan(.6);
 await page.waitForTimeout(1000);expect(Number(await page.locator('.visual-effects canvas').evaluate(e=>getComputedStyle(e).opacity))).toBe(1);
});
