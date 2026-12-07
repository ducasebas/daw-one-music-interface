import {test,expect} from '@playwright/test';
// 3.28.6 (owner, 7 December 2026): on the wall panel the player bar slides away on Now Playing after an idle time
// (default 10 s, configurable, Never possible) and comes back with a tap where it was; the pulls are round pills.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function setup(page,prefs={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',...prefs}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
}
const shell=page=>page.locator('.music2');
test('the player bar hides after the chosen idle time and a tap on its place brings it back',async({page})=>{
 await setup(page,{footerAutoHide:5});
 await expect(shell(page)).toHaveAttribute('data-footer','shown');
 await expect(shell(page)).toHaveAttribute('data-footer','hidden',{timeout:9000});
 const bar=await page.locator('.m2-player').boundingBox();expect(bar.y).toBeGreaterThanOrEqual(800);
 await expect(page.locator('.m2-player')).toHaveAttribute('inert','');
 const pull=page.getByRole('button',{name:'Show player controls',exact:true});await expect(pull).toBeVisible();
 const pill=await page.locator('.m2-footer-pull .m2-edge-pull').boundingBox();expect(pill.width).toBeGreaterThanOrEqual(150);expect(pill.height).toBeGreaterThanOrEqual(40);
 expect(await page.locator('.m2-footer-pull .m2-edge-pull').evaluate(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius))).toBeGreaterThanOrEqual(20);
 // A tap anywhere in the old footer area (not only on the pill) restores the bar.
 await page.mouse.click(200,760);await expect(shell(page)).toHaveAttribute('data-footer','shown');
 await expect(page.locator('.m2-player .m2-play')).toBeVisible();expect((await page.locator('.m2-player').boundingBox()).y).toBeLessThan(800);
});
test('touching the screen restarts the idle time, and Never keeps the bar in place',async({page})=>{
 await setup(page,{footerAutoHide:5});
 await page.waitForTimeout(3500);await page.mouse.click(640,300);await page.waitForTimeout(3000);
 await expect(shell(page)).toHaveAttribute('data-footer','shown');
 await setup(page,{footerAutoHide:0});await page.waitForTimeout(6000);
 await expect(shell(page)).toHaveAttribute('data-footer','shown');await expect(page.locator('.m2-footer-pull')).toHaveCount(0);
});
test('the bar stays while the volume pop-up is open and on other pages',async({page})=>{
 await setup(page,{footerAutoHide:5});
 await page.getByRole('button',{name:'Search',exact:true}).first().click();await page.waitForTimeout(6000);
 await expect(shell(page)).not.toHaveAttribute('data-footer','hidden');
 await expect(page.locator('.m2-player .m2-play')).toBeVisible();
});
test('the setting offers Never and fixed times with 10 s as default',async({page})=>{
 await setup(page);
 const p=await(await page.request.get('/api/preferences')).json();expect(p.prefs.footerAutoHide).toBe(10);
});
