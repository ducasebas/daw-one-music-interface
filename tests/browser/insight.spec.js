import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from './settings-helpers.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function prefs(page,patch){const t=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':t};await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',...patch(p.prefs)}}}});await page.request.post('/api/scenario',{data:{name:'Playback'}});}
// 3.18 INSIGHT
test('the wide Telemetry widget shows the chosen readings in two places of the strip',async({page})=>{
 await prefs(page,()=>({nowPlayingLook:'widgets',widgets:['clock','telemetry','source'],telemetry:['levels','cpu','memory']}));
 await page.goto(url);const tile=page.locator('.np-widgets .np-telemetry');await expect(tile).toBeVisible();
 await expect(tile.locator('.np-telemetry-item')).toHaveCount(3);await expect(tile).toContainText('CPU load');await expect(tile).toContainText('Memory');
 await expect(tile.locator('[data-metric=levels] strong')).toHaveText('Off');
 const strip=await page.locator('.np-widgets').boundingBox(),box=await tile.boundingBox();expect(box.width).toBeGreaterThan(strip.width*0.35);
});
test('every rest view shows what is playing unless it is switched off',async({page})=>{
 await prefs(page,p=>({screen:{...p.screen,mode:'clock',extended:true}}));
 await page.goto(url);await page.getByRole('button',{name:'Screen rest',exact:true}).click();
 const line=page.locator('.sleep-now-playing');await expect(line).toBeVisible();await expect(line).toContainText('Weightless');
 await prefs(page,p=>({screen:{...p.screen,mode:'clock',extended:true,showNowPlaying:false}}));
 await page.goto(url);await page.getByRole('button',{name:'Screen rest',exact:true}).click();await expect(page.locator('.sleep-surface')).toBeVisible();await expect(page.locator('.sleep-now-playing')).toHaveCount(0);
});
test('an unexpected restart is reported once and can be dismissed; Sensors shows the storage card',async({page})=>{
 await prefs(page,()=>({}));
 await page.route('**/api/events',r=>r.abort());
 await page.route('**/api/state',async r=>{const s=await(await page.request.get('/api/state')).json();await r.fulfill({json:{...s,unexpectedRestart:{at:'2026-11-30T09:10:00Z',lastSeen:'2026-11-30T09:01:00Z',reason:'watchdog'}}});});
 await page.goto(url);await page.getByRole('button',{name:'Notifications',exact:true}).click();
 const tray=page.getByRole('dialog',{name:'Notification panel'});await tray.getByRole('button',{name:'TuneBox restarted unexpectedly',exact:true}).click();await expect(tray.getByRole('heading',{name:'TuneBox restarted unexpectedly'})).toBeVisible();
 await expect(tray).toContainText('SD card');await tray.getByRole('button',{name:'Dismiss',exact:true}).click();
 await expect(tray.getByRole('button',{name:'TuneBox restarted unexpectedly',exact:true})).toHaveCount(0);
 await page.keyboard.press('Escape');await page.reload();await page.getByRole('button',{name:'Notifications',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'Notification panel'}).getByRole('button',{name:'TuneBox restarted unexpectedly'})).toHaveCount(0);
 await page.keyboard.press('Escape');await page.unrouteAll({behavior:'ignoreErrors'});
 await chooseSettingsSection(page,'Sensors',{open:true});await expect(page.locator('.storage-card')).toBeVisible();await expect(page.locator('.storage-card')).toContainText('SD card & storage');
});
