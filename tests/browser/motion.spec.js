import {test,expect} from '@playwright/test';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
async function prefs(page,patch){const t=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':t};await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',...patch(p.prefs)}}}});await page.request.post('/api/scenario',{data:{name:'Playback'}});}
const anim=(page,sel)=>page.locator(sel).first().evaluate(n=>getComputedStyle(n).animationName);
// 3.19 MOTION
test('pages, rest and the wake into Now Playing animate; the Animations switch turns it all off',async({page})=>{
 await prefs(page,()=>({}));await page.goto(url);
 await expect(page.locator('.music2')).toHaveAttribute('data-animations','on');
 await page.getByRole('button',{name:'Queue',exact:true}).first().click();expect(await anim(page,'.m2-content')).toMatch(/^(tb-page-in|m2-forward|m2-back)$/);
 await page.getByRole('button',{name:'Now Playing',exact:true}).first().click();
 await page.getByRole('button',{name:'Screen rest',exact:true}).click();await expect(page.locator('.sleep-surface')).toBeVisible();expect(await anim(page,'.sleep-surface')).toBe('tb-rest-in');
 const surface=page.locator('.sleep-surface');const box=await surface.boundingBox();
 await page.waitForTimeout(800);await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForTimeout(900);await page.mouse.up();
 await expect(page.locator('.music2')).toHaveAttribute('data-entering','true');expect(await anim(page,'.m2-track')).toBe('tb-rise');
 await expect(page.locator('.music2')).not.toHaveAttribute('data-entering','true',{timeout:3000});
 await prefs(page,()=>({animations:'off'}));await page.goto(url);
 await expect(page.locator('.music2')).toHaveAttribute('data-animations','off');
 await page.getByRole('button',{name:'Queue',exact:true}).first().click();expect(await anim(page,'.m2-content')).toBe('none');
});
