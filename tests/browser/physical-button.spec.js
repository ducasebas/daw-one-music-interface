import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from './settings-helpers.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function save(page,patch){
  const token=(await(await page.request.get('/api/updates')).json()).controlToken;
  const settings=await(await page.request.get('/api/preferences')).json();
  const response=await page.request.post('/api/preferences',{headers:{'X-TuneBox-Control':token},data:{revision:settings.revision,patch:typeof patch==='function'?patch(settings):patch}});
  expect(response.ok()).toBe(true);
}
test.beforeEach(async({page})=>{
  await save(page,p=>({language:'en',buttonAction:'screen-rest',prefs:{...p.prefs,startupAnimation:'off',button:{longPress:'power-off'}}}));
  await page.request.post('/api/scenario',{data:{name:'Playback'}});
});
test('large short/hold choices share Save, Cancel and defaults and persist after reopening',async({page})=>{
  await page.goto(url);await chooseSettingsSection(page,'System',{open:true});
  const card=page.getByRole('region',{name:'Physical power button',exact:true});await expect(card).toBeVisible();
  const short=card.getByRole('radiogroup',{name:'Short physical press',exact:true});
  const long=card.getByRole('radiogroup',{name:'Hold for 3 seconds',exact:true});
  await expect(long.getByRole('radio',{name:'Power off TuneBox',exact:true})).toHaveAttribute('aria-checked','true');
  const mute=short.getByRole('radio',{name:'Local audio standby (mute)',exact:true});await mute.click();
  const saveButton=page.getByRole('button',{name:'Save',exact:true});await expect(saveButton).toBeEnabled();
  await page.getByRole('button',{name:'Cancel',exact:true}).click();await expect(mute).toHaveAttribute('aria-checked','false');
  await long.getByRole('radio',{name:'Do nothing',exact:true}).click();await saveButton.click();await expect(page.locator('[data-saved=true]')).toBeVisible();
  expect((await(await page.request.get('/api/preferences')).json()).prefs.button.longPress).toBe('none');
  await page.reload();await chooseSettingsSection(page,'System',{open:true});await expect(long.getByRole('radio',{name:'Do nothing',exact:true})).toHaveAttribute('aria-checked','true');
  for(const choice of await card.getByRole('radio').all()){
    expect((await choice.boundingBox()).height).toBeGreaterThanOrEqual(76);
    expect(await choice.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  }
  await page.getByRole('button',{name:'Restore defaults',exact:true}).click();await saveButton.click();
  expect((await(await page.request.get('/api/preferences')).json()).prefs.button.longPress).toBe('power-off');
});
test('physical shutdown shows progress, blocks app input and can be dismissed only in simulation',async({page})=>{
  await page.route('**/api/events*',r=>r.abort());
  await page.route('**/api/state',async r=>{const response=await r.fetch(),state=await response.json();await r.fulfill({json:{...state,navigation:{...state.navigation,buttonShutdown:{id:'test-physical-off',simulated:true}}}});});
  await page.goto(url);
  const feedback=page.getByRole('status',{name:'Power off in progress',exact:true});await expect(feedback).toBeVisible();
  await expect(feedback).toContainText('Shutting down…');await expect(page.locator('#root')).toHaveJSProperty('inert',true);
  await feedback.getByRole('button',{name:'Return to simulation',exact:true}).click();await expect(feedback).not.toBeVisible();await expect(page.locator('#root')).toHaveJSProperty('inert',false);
});
