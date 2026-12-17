import {test,expect} from '@playwright/test';
// 3.28.12 (owner, 9 December 2026): bars return only through deliberate actions; a faint mark and a dropping bell in the
// collapsed menu; a pull to hide the player bar; a smoother volume slider without a constant spinner.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800}});
async function setup(page,prefs={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',headerHideSeconds:5,...prefs}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.request.post('/api/event',{headers,data:{type:'mute',value:false}});await page.request.post('/api/event',{headers,data:{type:'volume',value:32}});
 await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
}
const shell=page=>page.locator('.music2');
const touch=async page=>{await shell(page).dispatchEvent('pointerdown',{isPrimary:true,pointerType:'touch',bubbles:true});await shell(page).dispatchEvent('pointerup',{isPrimary:true,pointerType:'touch',bubbles:true});};
test('collapsed menu keeps a faint mark, drops a bell for attention, and a footer tap never brings the menu back',async({page})=>{
 await setup(page,{footerAutoHide:20});
 // A pull above the visible player bar slides it away (3.29.5: a tab standing on the bar's 3 px line).
 const hide=page.getByRole('button',{name:'Hide player controls',exact:true});await expect(hide).toBeVisible();
 const pill=await hide.boundingBox(),bar=await page.locator('.m2-player').boundingBox();expect(pill.y+pill.height).toBeLessThanOrEqual(bar.y+3);expect(pill.y).toBeLessThan(bar.y);
 await touch(page);await expect(shell(page)).toHaveAttribute('data-header','hidden',{timeout:15000});
 const ghost=page.locator('.m2-brand-ghost');await expect(ghost).toBeVisible();await expect(ghost).toHaveText(/TuneBox/);
 const g=await ghost.boundingBox();expect(g.x).toBeLessThan(40);expect(g.y).toBeLessThan(40);
 expect(Number(await ghost.evaluate(e=>getComputedStyle(e).opacity))).toBeLessThan(.6);
 // The simulation has a notification that needs attention: one bell drops in and opens the tray.
 const drop=page.locator('.m2-attention-drop');await expect(drop).toBeVisible();await page.waitForTimeout(1000);
 await page.screenshot({path:'test-results/collapsed-3-28-12.png'});
 // Using the footer while the menu is hidden keeps the menu hidden.
 await expect(shell(page)).toHaveAttribute('data-footer','shown');
 await page.locator('.m2-player').getByRole('button',{name:'Volume up'}).click();await page.waitForTimeout(400);
 await expect(shell(page)).toHaveAttribute('data-header','hidden');
 await drop.click();await expect(page.locator('dialog.wall-notifications[open]')).toBeVisible();
});
test('the hide pull slides the player bar away; flipping the album does not bring it back',async({page})=>{
 await setup(page,{footerAutoHide:30});await touch(page);
 await page.getByRole('button',{name:'Hide player controls',exact:true}).click();await expect(shell(page)).toHaveAttribute('data-footer','hidden');
 await page.mouse.click(190,370);await page.waitForTimeout(500);
 await expect(shell(page)).toHaveAttribute('data-footer','hidden');
 await page.getByRole('button',{name:'Show player controls',exact:true}).click();await expect(shell(page)).toHaveAttribute('data-footer','shown');
});
test('a quick volume step shows no spinner, and a drag moves the thumb between whole percentages',async({page})=>{
 await setup(page,{volumePopupMs:4000});
 await page.locator('.m2-player').getByRole('button',{name:'Volume up'}).click();
 const popup=page.getByRole('group',{name:'Volume'});await expect(popup).toBeVisible();
 await page.waitForTimeout(300);await expect(popup.locator('.ui-spinner')).toHaveCount(0);
 const slider=popup.getByRole('slider',{name:'Volume'}),box=await slider.boundingBox();
 const x=box.x+box.width*.3,y=box.y+box.height/2;await page.mouse.move(x,y);await page.mouse.down();
 for(let i=1;i<=6;i++)await page.mouse.move(x+i*3.3,y);
 const during=await slider.evaluate(e=>e.style.getPropertyValue('--touch-volume-progress'));
 expect(during).toMatch(/\d+\.\d+%/);
 await page.mouse.up();await page.waitForTimeout(200);
 const after=await slider.evaluate(e=>parseFloat(e.style.getPropertyValue('--touch-volume-progress')));expect(Number.isFinite(after)).toBe(true);
});
