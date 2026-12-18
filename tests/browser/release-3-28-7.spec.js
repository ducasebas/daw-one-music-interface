import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from './settings-helpers.js';
import {release} from '../../shared/release.js';
// 3.28.7 (owner, 7 December 2026): footer "i" with playback information, Visual effects on Now Playing, a see-through
// volume pop-up by default, settings as sub-pages with a collapsible category drawer, and a calm track radio pop-up.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function effectsSetting(page,on){
 await chooseSettingsSection(page,'Now Playing',{open:true});const box=page.getByLabel('Visual effects on Now Playing',{exact:true});if(on)await box.check();else await box.uncheck();
 await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved="true"]')).toBeVisible();await page.getByRole('button',{name:'Open Now Playing',exact:true}).click();
}
async function setup(page,prefs={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',footerAutoHide:0,...prefs}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
}
test('the footer i shows source, quality, output, volume, queue and software, read-only',async({page})=>{
 await setup(page);
 await page.getByRole('button',{name:'Playback information',exact:true}).click();
 const sheet=page.getByRole('dialog',{name:'Playback information'});await expect(sheet).toBeVisible();
 for(const label of ['Source','Source quality','Output','Automatic sound (DSP)','Volume','Software'])await expect(sheet.locator('dt',{hasText:label}).first()).toBeVisible();
 await expect(sheet).toContainText('Simulation');await expect(sheet).toContainText(release.label);
 await sheet.getByRole('button',{name:'Close',exact:true}).click();await expect(sheet).toHaveCount(0);
});
test('Visual effects runs a light show behind Now Playing, finds beats in the PCM measurement and stops when switched off',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 let n=0;await page.route('**/api/audio?watch=1*',r=>{n++;const kick=n%6===0;return r.fulfill({json:{enabled:true,configured:true,source:'squeezelite-pcm',simulated:false,status:'pcm',measurement:{channels:[{rmsDb:-12,peakDb:-6},{rmsDb:-12,peakDb:-6}],bandsDb:Array.from({length:32},(_,i)=>i<9?(kick?-8:-38):-40),silent:false,capturedAt:Date.now(),sourceUpdatedAt:Date.now()}}});});
 await setup(page);
 await expect(page.getByRole('button',{name:'Visual effects',exact:true})).toHaveCount(0);await effectsSetting(page,true);
 const layer=page.locator('.m2-playing[data-effects] > .visual-effects');await expect(layer).toBeVisible();await expect(layer).toHaveAttribute('data-style','aurora');
 await expect(page.locator('.visual-effects-label')).toContainText(/BPM/,{timeout:15000});
 // The canvas actually paints.
 expect(await page.locator('.visual-effects canvas').evaluate(c=>{const d=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;return d[0]+d[1]+d[2];})).toBeGreaterThan(0);
 // The cover and title stay above the effects.
 await expect(page.locator('.m2-track h2, .m2-track .track-title').first()).toBeVisible();
 await effectsSetting(page,false);await expect(layer).toHaveCount(0);
});
test('without a PCM measurement Visual effects says beats need the audio measurement',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.route('**/api/audio?watch=1*',r=>r.fulfill({json:{enabled:false,configured:false,status:'not-configured',measurement:null}}));
 await setup(page,{nowPlayingEffects:true});
 await expect(page.locator('.visual-effects')).toBeVisible();await expect(page.locator('.visual-effects-label')).toContainText('beats need the audio measurement');
});
test('the volume pop-up is see-through by default and solid when switched off',async({page})=>{
 await setup(page);
 await expect(page.locator('.music2')).toHaveAttribute('data-volume-glass','true');
 await setup(page,{volumePopupGlass:false});await expect(page.locator('.music2')).not.toHaveAttribute('data-volume-glass','true');
});
test('settings: the category column is a drawer behind a round pull, and each topic is its own sub-page',async({page})=>{
 await setup(page);
 await page.locator('.m2-header').getByRole('button',{name:'Settings',exact:true}).click();
 await page.getByRole('navigation',{name:'Settings categories'}).getByRole('button',{name:'Display & skins',exact:true}).click();
 const hub=page.locator('.settings-hub-v2');await expect(hub).toHaveAttribute('data-cats','closed');
 await expect(page.getByRole('navigation',{name:'Settings categories'})).toBeHidden();
 // Topic tabs use the full width now.
 const tabs=await page.getByRole('navigation',{name:'In this section'}).boundingBox();expect(tabs.width).toBeGreaterThan(1100);
 await expect(page.locator('.hub-section')).toHaveCount(1);await expect(page.locator('.hub-section')).toHaveAttribute('data-section','display');
 await page.getByRole('navigation',{name:'In this section'}).getByRole('button',{name:'Appearance'}).click();
 await expect(page.locator('.hub-section')).toHaveCount(1);await expect(page.locator('.hub-section')).toHaveAttribute('data-section','appearance');
 await page.getByRole('button',{name:'Show settings categories',exact:true}).click();await expect(hub).toHaveAttribute('data-cats','open');
 await page.getByRole('navigation',{name:'Settings categories'}).getByRole('button',{name:'Playback',exact:true}).click();
 await expect(hub).toHaveAttribute('data-cats','closed');await expect(page.locator('.hub-section')).toHaveAttribute('data-section','playback');
});
test('centred pop-ups keep their centre while they open (no jump at the end)',async({page})=>{
 await setup(page);await page.emulateMedia({reducedMotion:'no-preference'});
 await page.getByRole('button',{name:'Playback information',exact:true}).click();
 const sheet=page.getByRole('dialog',{name:'Playback information'});
 const early=await sheet.boundingBox();await page.waitForTimeout(500);const late=await sheet.boundingBox();
 expect(Math.abs((early.x+early.width/2)-(late.x+late.width/2))).toBeLessThan(4);
 expect(Math.abs((late.x+late.width/2)-640)).toBeLessThan(4);
});
