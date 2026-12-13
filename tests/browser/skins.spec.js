import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from './settings-helpers.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
test.beforeEach(async({page})=>{const t=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':t};await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off'}}}});await page.request.post('/api/scenario',{data:{name:'Playback'}});});
// 3.17.6: Now Playing is clean by default and every skin has a large preview. 3.26: the look (clean or with widgets)
// is chosen in one place, under Display, next to the widget choice; it is no longer repeated under Skins.
test('clean default, large skin previews, and the widget look is chosen and saved under Display',async({page})=>{
 await page.goto(url);await expect(page.locator('.m2-playing')).toBeVisible();await expect(page.locator('.np-widgets')).toHaveCount(0);
 await chooseSettingsSection(page,'Appearance',{open:true});
 await expect(page.locator('[data-section=appearance]').getByRole('group',{name:'Now Playing look',exact:true})).toHaveCount(0);
 const skins=page.getByRole('group',{name:'Skins',exact:true});const cards=skins.getByRole('button');expect(await cards.count()).toBeGreaterThanOrEqual(6);
 for(const card of await cards.all()){const box=await card.locator('.skin-preview').boundingBox();expect(box.width).toBeGreaterThanOrEqual(380);expect(box.height).toBeGreaterThanOrEqual(230);}
 await chooseSettingsSection(page,'Now Playing');
 const looks=page.locator('[data-section=playingview]').getByRole('group',{name:'Now Playing look',exact:true});await expect(looks.getByRole('button')).toHaveCount(2);
 await expect(looks.getByRole('button',{name:'Clean',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('button',{name:'Choose widgets: Now Playing widgets',exact:true})).toHaveCount(0);
 await looks.getByRole('button',{name:'With widgets',exact:true}).click();await expect(looks.locator('.skin-preview[data-look=widgets]')).toHaveCount(1);
 await expect(page.getByRole('button',{name:'Choose widgets: Now Playing widgets',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();
 expect((await(await page.request.get('/api/preferences')).json()).prefs.nowPlayingLook).toBe('widgets');await chooseSettingsSection(page,'Widgets');await expect(page.getByRole('button',{name:'Choose widgets: Now Playing widgets',exact:true})).toBeVisible();
 await page.goto(url);await expect(page.locator('.np-widgets')).toBeVisible();
});
