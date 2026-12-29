import {test,expect} from '@playwright/test';
import {openVolume} from './volume-helpers.js';

for(const wall of [false,true])for(const action of ['Next track','Mute'])test(`${action} feedback stays on the pressed button without a separate footer loading ring (${wall?'wall':'wide'})`,async({page})=>{
 if(wall)await page.setViewportSize({width:1280,height:800});
 const token=(await(await page.request.get('/api/updates')).json()).controlToken;
 await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});
 const prefs=(await(await page.request.get('/api/preferences')).json());
 await page.request.post('/api/preferences',{headers:{'X-TuneBox-Control':token},data:{revision:prefs.revision,patch:{setupCompleted:true,prefs:{...prefs.prefs,startupAnimation:'off'}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.goto('/?gui=2&screen=1&display=dsi-production'+(wall?'&panel=wall-16-10':''));
 let release;const held=new Promise(resolve=>{release=resolve;});
 await page.route('**/api/event',async route=>{await held;await route.continue();});
 try{
  // Mute becomes Unmute after success; retain the same physical control.
  // 3.28.5: on the wall panel, mute lives in the volume pop-up.
  if(wall&&action==='Mute')await openVolume(page);
  const next=action==='Mute'?page.locator(wall?'.touch-volume-popup-mute':'.m2-mute'):page.getByRole('button',{name:action,exact:true});await next.click();
  await expect(next).toHaveAttribute('aria-busy','true');await expect(next).toBeDisabled();
  await expect(page.locator('.m2-player-status')).toHaveAttribute('data-feedback','pending');
  const footer=await page.locator('.m2-player-status').evaluate(n=>getComputedStyle(n,'::before').content);
  expect(['none','normal']).toContain(footer);
  if(wall&&action==='Mute')await expect(page.locator('.touch-volume-popup .ui-spinner')).toBeVisible();
  else expect(await next.evaluate(n=>getComputedStyle(n,'::after').content)).toBe('""');
  release();await expect(next).toHaveAttribute('aria-busy','false');await expect(next).toBeEnabled();
 }finally{release();await page.unrouteAll({behavior:'wait'});}
});

for(const action of ['queue-select','queue-remove'])test(`${action} marks only the requested queue item and recovers from a rejected command`,async({page})=>{
 await page.setViewportSize({width:1280,height:800});
 const token=(await(await page.request.get('/api/updates')).json()).controlToken;
 await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});
 const prefs=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers:{'X-TuneBox-Control':token},data:{revision:prefs.revision,patch:{setupCompleted:true,prefs:{...prefs.prefs,startupAnimation:'off'}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.goto('/?gui=2&screen=1&display=dsi-production&panel=wall-16-10');
 await page.locator('.m2-header nav').getByRole('button',{name:'Queue',exact:true}).click();
 let release;const held=new Promise(resolve=>{release=resolve;});
 await page.route('**/api/event',async route=>{await held;await route.fulfill({status:409,json:{error:'Queue changed. Choose a track again.'}});});
 try{
  const rows=page.locator('.m2-queue-row'),row=rows.nth(1),button=row.locator(action==='queue-select'?':scope>button:first-of-type':':scope>button:last-child');
  await button.click();
  // 3.30.5: on the wall a removal first offers Undo for five seconds, with the row hidden; then it is sent.
  if(action==='queue-remove'){await expect(page.getByRole('button',{name:'Undo'})).toBeVisible();await expect(row).toBeHidden();await expect(page.getByRole('button',{name:'Undo'})).toHaveCount(0,{timeout:8000});await expect(row).toBeVisible();}
  await expect(button).toHaveAttribute('aria-busy','true');await expect(button).toBeDisabled();
  await expect(page.locator('.m2-queue-row>button[aria-busy=true]')).toHaveCount(1);
  expect(await button.evaluate(n=>getComputedStyle(n,'::after').content)).toBe('""');
  release();await expect(button).toHaveAttribute('aria-busy','false');await expect(button).toBeEnabled();
  await expect(page.locator('.m2-player-status')).toContainText('Queue changed. Choose a track again.');
 }finally{release();await page.unrouteAll({behavior:'wait'});}
});
