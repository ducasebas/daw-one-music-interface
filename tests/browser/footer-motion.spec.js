import {test,expect} from '@playwright/test';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
async function setup(page,animations){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',animations}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
}
const footerAnimations=page=>page.evaluate(()=>document.getAnimations().filter(a=>a.effect?.target?.closest?.('.m2-player')&&!a.animationName).map(a=>a.effect.target.className||a.effect.target.tagName));
test('3.28.4: footer buttons glide to their new place between full and compact, and the Now Playing button rises in',async({page},info)=>{
 await setup(page,'on');
 const before=await page.locator('.m2-play').boundingBox();
 await page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name:'Queue'}).click();
 const moving=await footerAnimations(page);
 expect(moving.length).toBeGreaterThan(1);expect(moving.join(' ')).toContain('m2-current');
 await page.waitForTimeout(150);await page.screenshot({path:info.outputPath('mid-flight.png')});
 await page.waitForTimeout(700);expect(await footerAnimations(page)).toEqual([]);
 const after=await page.locator('.m2-play').boundingBox();expect(Math.abs(after.x-before.x)+Math.abs(after.y-before.y)).toBeGreaterThan(0);
 // And back: Now Playing again.
 await page.locator('.m2-current').click();expect((await footerAnimations(page)).length).toBeGreaterThan(0);
});
test('3.28.4: with Animations off the footer changes without motion',async({page})=>{
 await setup(page,'off');
 await page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name:'Queue'}).click();
 await expect(page.locator('.m2-current')).toBeVisible();expect(await footerAnimations(page)).toEqual([]);
});
