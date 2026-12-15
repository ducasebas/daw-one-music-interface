import {test,expect} from '@playwright/test';
// 3.29.5 (owner, 15 December 2026): "de header en footer bedienen moet prioriteit krijgen, soms haperen ze. en de pijlen
// zijn niet mooi, geen geheel met de balken."
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
async function prefs(page,patch){const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',...patch}}}});}
async function open(page,patch){await page.goto(url);await prefs(page,patch);await page.request.post('/api/scenario',{data:{name:'Playback'}});await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});await page.waitForTimeout(600);}
test.afterEach(async({page})=>prefs(page,{}));
const tab=(page,bar,pull)=>page.evaluate(([bar,pull])=>{const b=document.querySelector(bar),p=document.querySelector(pull);if(!b||!p)return null;const br=b.getBoundingClientRect(),pr=p.getBoundingClientRect(),bs=getComputedStyle(b),ps=getComputedStyle(p);
 return {bar:[br.top,br.bottom],tab:[pr.top,pr.bottom],tabBorder:[ps.borderTopWidth,ps.borderBottomWidth,ps.borderLeftColor],barLine:[bs.borderBottomWidth,bs.borderTopWidth,bs.borderBottomColor,bs.borderTopColor]};},[bar,pull]);
test('the pulls are tabs cut from the bar lines, in the bar colour',async({page})=>{
 await open(page,{nowPlayingLook:'clean',footerAutoHide:30});
 const head=await tab(page,'.m2-header','.m2-header-pull');
 expect(head.tab[0]).toBe(head.bar[1]-2);expect(head.tabBorder[0]).toBe('0px');expect(head.tabBorder[1]).toBe(head.barLine[0]);expect(head.tabBorder[2]).toBe(head.barLine[2]);
 const foot=await tab(page,'.m2-player','.m2-footer-hide');
 expect(foot.tab[1]).toBe(foot.bar[0]+3);expect(foot.tabBorder[1]).toBe('0px');expect(foot.tabBorder[0]).toBe(foot.barLine[1]);expect(foot.tabBorder[2]).toBe(foot.barLine[3]);
 await page.getByRole('button',{name:'Hide menu',exact:true}).click();await page.getByRole('button',{name:'Hide player controls',exact:true}).click();await page.waitForTimeout(1100);
 expect(await page.locator('.m2-header-pull').evaluate(e=>e.getBoundingClientRect().top)).toBe(0);
 expect(await page.locator('.m2-footer-pull>.m2-edge-pull').evaluate(e=>e.getBoundingClientRect().bottom)).toBe(800);
 expect(await page.locator('.m2-player').evaluate(e=>e.getBoundingClientRect().top)).toBeGreaterThanOrEqual(800);
 await page.screenshot({path:'test-results/tabs-3-29-5.png'});
});
test('a tap on a bar pull starts the slide before the shell re-renders',async({page})=>{
 await open(page,{nowPlayingLook:'clean',footerAutoHide:30});
 const states=await page.evaluate(()=>{const shell=document.querySelector('main.music2'),out=[];
  document.querySelector('.m2-header-pull').click();out.push(shell.dataset.header);
  document.querySelector('.m2-footer-hide').click();out.push(shell.dataset.footer);return out;});
 expect(states).toEqual(['hidden','hidden']);
 await expect(page.locator('main.music2')).toHaveAttribute('data-header','hidden');await expect(page.locator('main.music2')).toHaveAttribute('data-footer','hidden');
 await page.getByRole('button',{name:'Show menu',exact:true}).click();await expect(page.locator('main.music2')).toHaveAttribute('data-header','shown');
});
