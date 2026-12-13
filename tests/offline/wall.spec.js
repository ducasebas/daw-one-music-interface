import {holdToWake} from '../browser/wake-helper.js';
import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from '../browser/settings-helpers.js';
test.use({viewport:{width:1280,height:800}});
test('production wall settings and Dutch choice survive offline reload; screen wake stays local',async({page})=>{
 await page.request.post('/api/scenario',{data:{name:'Playback'}});await page.goto('/?gui=2&screen=1&display=hdmi-development&panel=wall-16-10');await page.evaluate(()=>navigator.serviceWorker.ready);
 await chooseSettingsSection(page,'Screen rest',{open:true});await page.getByRole('radiogroup',{name:'Screen rest view'}).locator('button[data-mode=playing]').click();await page.getByRole('button',{name:'Save',exact:true}).click();
 await page.context().setOffline(true);await page.reload();await expect(page.getByLabel('Software version',{exact:true})).toHaveAttribute('data-alignment','offline');await chooseSettingsSection(page,'Screen rest',{open:true});await expect(page.getByRole('radiogroup',{name:'Screen rest view'}).locator('button[data-mode=playing]')).toHaveAttribute('aria-checked','true');await page.getByRole('radiogroup',{name:'Screen rest view'}).locator('button[data-mode=black]').click();await page.locator('.m2-header').getByRole('button',{name:'Screen rest',exact:true}).click();await holdToWake(page,page.getByRole('button',{name:'Wake display',exact:true}));await expect(page.locator('.sleep-surface')).not.toBeVisible();await page.context().setOffline(false);
});
