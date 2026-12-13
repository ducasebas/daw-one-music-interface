import {test,expect} from '@playwright/test';
import {chooseSettingsSection,chooseDeveloperTopic} from './settings-helpers.js';
import {settingsSections,settingsGroup,settingsPageHints} from '../../shared/interface.js';
import {roomDefaults} from '../../shared/room-measurement.js';
import {translate} from '../../shared/i18n.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function prepare(page,language='en'){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken;
 await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});
 await page.request.post('/api/measurement/profile',{headers:{'X-TuneBox-Control':token},data:roomDefaults()});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers:{'X-TuneBox-Control':token},data:{revision:p.revision,patch:{language,setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',headerAutoHide:false}}}});
 let controls=[20,32,50,80,125,200,315,500,800,1250,2000,3150,5000,8000,16000].map((v,i)=>({id:i+2,name:String(v).padStart(5,'0')+' Hz',type:'INTEGER',min:-15,max:15,value:0}));
 controls.push({id:22,name:'Equalizer',min:0,max:1,value:0,type:'ENUMERATED',options:[{value:0,label:'On'},{value:1,label:'Off'}]},...['Left','Right'].map((side,i)=>({id:23+i,name:'Channel '+side+' Gain',min:-110,max:0,value:-9,type:'INTEGER'})));
 const writes=[];
 await page.route('**/api/device',route=>{const b=route.request().postDataJSON();if(b.command==='dsp')return route.fulfill({json:{supported:true,controls,faults:[]}});if(b.command==='dsp-set'){writes.push(b.args.controls);controls=controls.map(c=>({...c,value:b.args.controls.find(x=>x.id===c.id)?.value??c.value}));return route.fulfill({json:{saved:true,supported:true,controls,faults:[]}});}if(b.command==='measurement-status')return route.fulfill({json:{supported:true,running:false,phase:'idle',output:'plughw:CARD=LouderRaspberry,DEV=0',microphones:[{id:'hw:2,0',name:'UMIK-1'}]}});return route.continue();});
 return {writes};
}
async function open(page,name){await page.goto(url);await chooseSettingsSection(page,name,{open:true});}
async function touchDrag(page,slider,{dx=0,dy=0,fraction=.8},browserName){
 await slider.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest'}));const r=await slider.boundingBox(),x=r.x+r.width*fraction,y=r.y+r.height/2;
 if(browserName==='chromium'){
  const session=await page.context().newCDPSession(page);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=12;i++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/12,y:y+dy*i/12}]});
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
 }else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:12});await page.mouse.up();}
}

test('a vertical swipe starting on Bass scrolls without changing sound or enabling Save',async({page,browserName})=>{
 const f=await prepare(page);await open(page,'Audio');const bass=page.getByRole('slider',{name:'Bass',exact:true});await expect(bass).toHaveValue('0');
 const body=page.locator('.hub-body');await bass.evaluate(e=>e.scrollIntoView({block:'center'}));const before=await body.evaluate(e=>e.scrollTop);
 await touchDrag(page,bass,{dx:3,dy:-110},browserName);
 await expect(bass).toHaveValue('0');expect(f.writes).toEqual([]);await expect(page.locator('.hub-savebar').getByRole('button',{name:'Save',exact:true})).toBeDisabled();
 if(browserName==='chromium')await expect.poll(()=>body.evaluate(e=>e.scrollTop)).toBeGreaterThan(before);
 else{await page.mouse.wheel(0,120);await expect.poll(()=>body.evaluate(e=>e.scrollTop)).toBeGreaterThan(before);}
});

test('a rail tap leaves Bass alone; a horizontal drag is relative and keyboard moves one step',async({page,browserName})=>{
 const f=await prepare(page);await open(page,'Audio');const bass=page.getByRole('slider',{name:'Bass',exact:true});await expect(bass).toHaveValue('0');
 await touchDrag(page,bass,{dx:0,dy:0},browserName);await expect(bass).toHaveValue('0');
 const bar=await page.locator('.hub-savebar').boundingBox();await touchDrag(page,bass,{dx:40,dy:2},browserName);await expect(bass).toHaveValue('1');
 await bass.focus();await page.keyboard.press('ArrowRight');await expect(bass).toHaveValue('2');
 const after=await page.locator('.hub-savebar').boundingBox();expect(after.y).toBe(bar.y);expect(f.writes).toEqual([]);
 await page.locator('.hub-savebar').getByRole('button',{name:'Cancel',exact:true}).click();await expect(bass).toHaveValue('0');
});

test('changing a subpage protects unsaved tone, and confirmed Save applies only reviewed local EQ',async({page})=>{
 const f=await prepare(page);await open(page,'Audio');await page.getByRole('slider',{name:'Bass',exact:true}).fill('2');
 await page.getByRole('navigation',{name:'In this section'}).getByRole('button',{name:'Equalizer',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Unsaved changes'});await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:'Stay here',exact:true}).click();await expect(page.locator('[data-section=audio]')).toBeVisible();
 await page.getByRole('navigation',{name:'In this section'}).getByRole('button',{name:'Equalizer',exact:true}).click();await dialog.getByRole('button',{name:'Save and continue',exact:true}).click();
 await expect(page.locator('[data-section=equalizer]')).toBeVisible();expect(f.writes.length).toBe(1);expect(f.writes.flat().some(c=>c.id===23||c.id===24)).toBe(false);
 await expect(page.getByRole('slider',{name:'Channel Left Gain',exact:true})).toHaveCount(0);
 await expect(page.locator('.hub-savebar').getByRole('button',{name:'Save',exact:true})).toBeDisabled();
});

for(const language of ['en','nl'])test(`every settings page has one purpose, fixed navigation, visible save actions and bounded content (${language})`,async({page})=>{
 test.setTimeout(120000);const f=await prepare(page,language);await page.goto(url);await expect(page.locator('html')).toHaveAttribute('lang',language);
 await page.locator('.m2-header').getByRole('button',{name:translate('Settings',language),exact:true}).click();
 for(const [id,title] of settingsSections){
  await chooseSettingsSection(page,title);await expect(page.locator('.settings-page-heading h3')).toHaveText(translate(title,language));
  await expect(page.locator('.settings-page-hint')).toHaveText(translate(settingsPageHints[id],language));
  expect(await page.locator('.hub-body').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  const nav=page.getByRole('navigation',{name:translate('In this section',language)}),save=page.locator('.hub-savebar'),group=settingsGroup(id);
  if(group.sections.length>1){await expect(nav.getByRole('button',{name:translate(title,language),exact:true})).toHaveAttribute('aria-current','location');await expect(nav).toBeInViewport({ratio:1});}
  await expect(save.getByRole('button',{name:translate('Save',language),exact:true})).toBeInViewport({ratio:1});
  await expect(page.locator('.hub-body input[type=range]:not(.setting-range)')).toHaveCount(0);
  const restore=page.getByRole('button',{name:translate('Restore defaults',language),exact:true});if(await restore.count()){const b=await restore.boundingBox(),clock=await page.locator('.header-clock').boundingBox();expect(b.x+b.width).toBeLessThanOrEqual(clock.x-12);}
  const heading=await page.locator('.hub-heading').boundingBox();await page.locator('.hub-body').evaluate(e=>e.scrollTop=e.scrollHeight);expect((await page.locator('.hub-heading').boundingBox()).y).toBe(heading.y);
  await expect(page.locator('.hub-scroll-status')).toHaveText('');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(1280);expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBe(800);
  if(['audio','measurement','equalizer','volume'].includes(id)){await page.locator('.hub-body').evaluate(e=>e.scrollTop=0);const overflow=await page.locator('.hub-body').evaluate(e=>e.scrollHeight-e.clientHeight>12);await expect(page.locator('.hub-scroll-status')).toHaveText(overflow?'↓ '+translate('More below',language):'');await page.screenshot({path:test.info().outputPath(`settings-${id}-${language}.png`)});}
 }
 expect(f.writes).toEqual([]);
});

test('room setup includes optional microphone calibration in the guided route without playing sound',async({page})=>{
 await prepare(page);await page.goto(url);await chooseSettingsSection(page,'Audio',{open:true});
 await page.getByRole('navigation',{name:'In this section'}).getByRole('button',{name:'Room measurement',exact:true}).click();
 await expect(page.getByRole('list',{name:'Room measurement plan'})).toBeVisible();await expect(page.locator('.room-measurement')).toHaveCount(0);
 await page.getByRole('button',{name:/^Start room setup/}).click();const wizard=page.getByRole('dialog',{name:'Room correction'});
 for(let i=0;i<2;i++)await wizard.getByRole('button',{name:'Continue',exact:true}).click();
 const calibration=wizard.getByRole('region',{name:'Microphone calibration',exact:true});await expect(calibration).toBeVisible();await expect(calibration).toContainText('You can continue without one.');
 await expect(calibration.locator('input[type=file]')).toHaveCount(0);await expect(calibration.getByRole('button',{name:'Reload calibration file',exact:true})).toBeVisible();await expect(wizard.getByRole('button',{name:'Continue',exact:true})).toBeEnabled();
 await wizard.screenshot({path:test.info().outputPath('microphone-calibration.png')});await wizard.getByRole('button',{name:'Finish later',exact:true}).click();await expect(wizard).toHaveCount(0);
});

test('a calibration file can be uploaded in the browser wizard and its curve is saved before measuring',async({page})=>{
 await prepare(page);await page.goto(url.replace('&screen=1',''));await chooseSettingsSection(page,'Audio',{open:true});await page.getByRole('navigation',{name:'In this section'}).getByRole('button',{name:'Room measurement',exact:true}).click();await page.getByRole('button',{name:/^Start room setup/}).click();
 const wizard=page.getByRole('dialog',{name:'Room correction'});for(let i=0;i<2;i++)await wizard.getByRole('button',{name:'Continue',exact:true}).click();
 const file=wizard.getByLabel('Microphone calibration file',{exact:true});await file.setInputFiles({name:'microphone-90deg.txt',mimeType:'text/plain',buffer:Buffer.from('20 0\n1000 1\n20000 -1\n')});
 await expect(wizard.getByText('Calibration file loaded. Continue or save to keep it.')).toBeVisible();
 await file.setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('not a calibration file')});await expect(wizard.getByRole('alert')).toContainText('Use a microphone response file');
 await wizard.getByRole('button',{name:'Continue',exact:true}).click();await wizard.getByRole('button',{name:'Save and continue to the measurement',exact:true}).click();
 expect((await(await page.request.get('/api/measurement/profile')).json()).calibration).toEqual([[20,0],[1000,1],[20000,-1]]);await expect(wizard.getByRole('heading',{name:'Measurement 1 of 2: your room as it is'})).toBeVisible();
 await expect(page.getByRole('dialog',{name:'Start audible measurement'})).toHaveCount(0);
});

test('crossfade ignores vertical swipes and commits a deliberate horizontal adjustment only once',async({page,browserName})=>{
 await prepare(page);const writes=[];
 await page.route('**/api/music/crossfade',r=>{if(r.request().method()==='POST')writes.push(r.request().postDataJSON());return r.fulfill({json:{supported:true,kind:'global',enabled:true,mode:'standard_crossfade',min:1,max:15,step:1,seconds:writes.at(-1)?.seconds??10,modes:['standard_crossfade']}});});
 await open(page,'Playback');const slider=page.getByRole('slider',{name:'Crossfade length',exact:true});await expect(slider).toHaveValue('10');
 await touchDrag(page,slider,{dx:3,dy:-90},browserName);await expect(slider).toHaveValue('10');expect(writes).toEqual([]);
 await touchDrag(page,slider,{dx:Math.max(40,(await slider.boundingBox()).width*.12),dy:1},browserName);await expect.poll(()=>writes.length).toBe(1);expect(writes[0].seconds).toBe(Number(await slider.inputValue()));expect(writes[0].seconds).toBeGreaterThan(10);
});

test('restoring one page keeps the other audio, rest and widget settings',async({page})=>{
 const f=await prepare(page),token=(await(await page.request.get('/api/updates')).json()).controlToken,p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers:{'X-TuneBox-Control':token},data:{revision:p.revision,patch:{display:{...p.display,brightness:20,timeoutSeconds:120,offAfterSeconds:7200},prefs:{...p.prefs,widgets:['clock','power'],visualizerSensitivity:6}}}});
 await open(page,'Brightness');await page.getByRole('button',{name:'Restore defaults',exact:true}).click();await page.locator('.hub-savebar').getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();
 let saved=await(await page.request.get('/api/preferences')).json();expect(saved.display).toMatchObject({timeoutSeconds:120,offAfterSeconds:7200});expect(saved.prefs.widgets).toEqual(['clock','power']);
 await chooseSettingsSection(page,'Audio');await page.getByRole('slider',{name:'Bass',exact:true}).fill('2');await page.getByRole('button',{name:'Restore defaults',exact:true}).click();await page.locator('.hub-savebar').getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();
 saved=await(await page.request.get('/api/preferences')).json();expect(saved.prefs.visualizerSensitivity).toBe(6);expect(saved.prefs.widgets).toEqual(['clock','power']);expect(f.writes.flat().some(c=>c.id===23||c.id===24)).toBe(false);
});

test('room setup shows a slow profile read and can retry a failed read without losing edits',async({page})=>{
 await prepare(page);let release;const gate=new Promise(r=>release=r);let read=0;
 await page.route('**/api/measurement/profile',async r=>{if(r.request().method()!=='GET')return r.continue();read++;if(read===1){await gate;return r.fulfill({status:503,json:{error:'unavailable'}});}return r.continue();});
 await open(page,'Audio');await page.getByRole('navigation',{name:'In this section'}).getByRole('button',{name:'Room measurement',exact:true}).click();await page.getByRole('button',{name:/^Start room setup/}).click();
 const wizard=page.getByRole('dialog',{name:'Room correction'});await expect(wizard).toHaveAttribute('aria-busy','true');await expect(wizard.getByRole('button',{name:'Continue',exact:true})).toBeDisabled();release();
 await expect(wizard.getByRole('alert')).toHaveText('The room profile could not be loaded');await wizard.getByRole('button',{name:'Try again',exact:true}).click();await expect(wizard.getByRole('button',{name:'Continue',exact:true})).toBeEnabled();await expect(wizard.getByRole('button',{name:'More · Length',exact:true})).toBeEnabled();
});

test('bypassed and custom EQ have clear sound states, and choosing a preset is staged',async({page})=>{
 const f=await prepare(page);await open(page,'Equalizer');const eq=page.getByRole('checkbox',{name:'Equalizer',exact:true});await eq.uncheck();await page.locator('.hub-savebar').getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();
 const nav=page.getByRole('navigation',{name:'In this section'});await nav.getByRole('button',{name:'Sound',exact:true}).click();
 await expect(page.getByText('Equalizer is off. Choose a sound preset to enable it when you save.')).toBeVisible();await expect(page.getByRole('slider',{name:'Bass',exact:true})).toBeDisabled();await expect(page.getByRole('radio',{checked:true})).toHaveCount(0);
 const count=f.writes.length;await page.getByRole('radio',{name:/^Flat/}).click();await expect(page.getByRole('slider',{name:'Bass',exact:true})).toBeEnabled();expect(f.writes).toHaveLength(count);await page.locator('.hub-savebar').getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();
 await nav.getByRole('button',{name:'Equalizer',exact:true}).click();await page.getByRole('slider',{name:'EQ 20 Hz',exact:true}).fill('-2');await page.locator('.hub-savebar').getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();await nav.getByRole('button',{name:'Sound',exact:true}).click();
 await expect(page.getByText('The EQ was changed under Advanced. These controls take over only when you change them here.')).toBeVisible();await expect(page.getByRole('radio',{checked:true})).toHaveCount(0);expect(f.writes.flat().some(c=>c.id===23||c.id===24)).toBe(false);
});

test('an interrupted horizontal adjustment restores its starting value without saving',async({page,browserName})=>{
 const f=await prepare(page);await open(page,'Audio');const bass=page.getByRole('slider',{name:'Bass',exact:true});await expect(bass).toHaveValue('0');await bass.evaluate(e=>e.scrollIntoView({block:'center'}));const r=await bass.boundingBox(),x=r.x+r.width*.5,y=r.y+r.height/2;
 if(browserName==='chromium'){
  const session=await page.context().newCDPSession(page);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+80,y}]});await expect(bass).not.toHaveValue('0');await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await session.detach();
 }else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+80,y,{steps:10});await expect(bass).not.toHaveValue('0');await bass.locator('..').locator('.setting-range-gesture').dispatchEvent('pointercancel');await page.mouse.up();}
 await expect(bass).toHaveValue('0');await expect(page.locator('.hub-savebar').getByRole('button',{name:'Save',exact:true})).toBeDisabled();expect(f.writes).toEqual([]);
});

test('disabling an ancestor fieldset during a drag stops movement and commits nothing',async({page,browserName})=>{
 await prepare(page);const writes=[];
 await page.route('**/api/music/crossfade',r=>{if(r.request().method()==='POST')writes.push(r.request().postDataJSON());return r.fulfill({json:{supported:true,kind:'global',enabled:true,mode:'standard_crossfade',min:1,max:15,step:1,seconds:writes.at(-1)?.seconds??10,modes:['standard_crossfade']}});});
 await open(page,'Playback');const slider=page.getByRole('slider',{name:'Crossfade length',exact:true});await slider.evaluate(e=>e.scrollIntoView({block:'center'}));const r=await slider.boundingBox(),x=r.x+r.width*.5,y=r.y+r.height/2;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+r.width*.12,y,{steps:10});await expect(slider).not.toHaveValue('10');
 await slider.evaluate(e=>e.closest('fieldset').disabled=true);await expect(slider).toBeDisabled();const held=await slider.inputValue();
 await page.mouse.move(x+r.width*.25,y,{steps:10});await page.mouse.up();await expect(slider).toHaveValue(held);expect(writes).toEqual([]);
 await slider.evaluate(e=>e.closest('fieldset').disabled=false);await touchDrag(page,slider,{dx:-r.width*.15,dy:0,fraction:.5},browserName);await expect.poll(()=>writes.length).toBe(1);
});

test('technical timing controls also ignore vertical swipes and stage only deliberate changes',async({page,browserName})=>{
 const f=await prepare(page);await page.goto(url);await chooseDeveloperTopic(page,'Audio',{open:true});
 const timing=page.locator('.timing-controls'),slider=timing.getByRole('slider',{name:'Screen delay',exact:true});
 await expect(timing.locator('input[type=range]:not(.setting-range)')).toHaveCount(0);await expect(slider).toHaveValue('0');
 await touchDrag(page,slider,{dx:2,dy:-90},browserName);await expect(slider).toHaveValue('0');await expect(page.locator('.hub-savebar').getByRole('button',{name:'Save',exact:true})).toBeDisabled();
 await touchDrag(page,slider,{dx:40,dy:1,fraction:.4},browserName);expect(Number(await slider.inputValue())).toBeGreaterThan(0);expect(f.writes).toEqual([]);
 await page.locator('.hub-savebar').getByRole('button',{name:'Cancel',exact:true}).click();await expect(slider).toHaveValue('0');expect((await(await page.request.get('/api/preferences')).json()).prefs.timing.screenDelayMs).toBe(0);
});
