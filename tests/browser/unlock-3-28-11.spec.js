import {test,expect} from '@playwright/test';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800}});
test('3.28.12: the settings lock has its own number pad, shakes on a wrong PIN and opens into Settings without a keyboard',async({page})=>{
 let unlocked=false,attempts=0;
 await page.route('**/api/security/status',r=>r.fulfill({json:{enabled:true,unlocked,remainingSeconds:0}}));
 await page.route('**/api/security/unlock',r=>{attempts++;if(attempts===1)return r.fulfill({status:403,json:{error:'Incorrect PIN'}});unlocked=true;return r.fulfill({json:{enabled:true,unlocked:true,remainingSeconds:0}});});
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'}).catch(()=>{});
 await page.getByRole('button',{name:/^Settings$/}).first().click();
 const card=page.locator('.unlock-card');await expect(card).toBeVisible();await expect(card).toHaveAttribute('data-state','locked');
 const pad=card.getByRole('group',{name:'Number pad'}),key=k=>pad.getByRole('button',{name:k,exact:true});
 await expect(card.locator('.unlock-dots i')).toHaveCount(6);await expect(card.locator('.unlock-dots i[data-filled]')).toHaveCount(0);
 await expect(key('Unlock')).toBeDisabled();
 for(const d of '123')await key(d).click();await expect(card.locator('.unlock-dots i[data-filled]')).toHaveCount(3);await expect(key('Unlock')).toBeDisabled();
 await key('9').click();await key('Delete digit').click();await key('4').click();await expect(card.locator('.unlock-dots i[data-filled]')).toHaveCount(4);
 await key('Unlock').click();
 await expect(card.locator('.unlock-dots[data-shake]')).toHaveCount(1);await expect(card.getByRole('status')).toContainText('Incorrect PIN');await expect(card.locator('.unlock-dots i[data-filled]')).toHaveCount(0);
 await expect(page.getByRole('dialog',{name:'Touch keyboard'})).toHaveCount(0);
 // The card stays clear of the player bar and uses no backdrop blur or large shadow.
 const box=await card.boundingBox(),footer=await page.locator('.m2-player').boundingBox();expect(box.y+box.height).toBeLessThan(footer.y);
 const style=await card.evaluate(e=>{const s=getComputedStyle(e);return {shadow:s.boxShadow,filter:s.backdropFilter};});expect(style.shadow).toBe('none');expect(['none',''].includes(style.filter)).toBe(true);
 await page.waitForTimeout(500);await page.screenshot({path:'test-results/unlock-card.png'});
 for(const d of '1234')await key(d).click();await key('Unlock').click();
 await expect(card).toHaveAttribute('data-state','open');await expect(card).toContainText('Unlocked');
 await expect(card).toHaveCount(0,{timeout:3000});await expect(page.locator('.settings-hub-v2.settings-revealed')).toBeVisible();
});
test('3.28.12: a hardware keyboard can still type the PIN and Enter unlocks',async({page})=>{
 let unlocked=false;
 await page.route('**/api/security/status',r=>r.fulfill({json:{enabled:true,unlocked,remainingSeconds:0}}));
 await page.route('**/api/security/unlock',r=>{unlocked=true;return r.fulfill({json:{enabled:true,unlocked:true,remainingSeconds:0}});});
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'}).catch(()=>{});
 await page.getByRole('button',{name:/^Settings$/}).first().click();
 const card=page.locator('.unlock-card');await card.getByLabel('PIN',{exact:true}).fill('4321');await expect(card.locator('.unlock-dots i[data-filled]')).toHaveCount(4);
 await card.getByLabel('PIN',{exact:true}).press('Enter');await expect(card).toHaveCount(0,{timeout:3000});
});
