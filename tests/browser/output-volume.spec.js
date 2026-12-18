import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from './settings-helpers.js';
import {openVolume} from './volume-helpers.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
const sessionId='11111111-2222-4333-8444-555555555555';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function emit(page,state){await page.evaluate(v=>window.tbState.onmessage({data:JSON.stringify(v)}),state);}
async function fixture(page,{connected=true,muteLevel=2}={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken;
 // Do not inherit a preceding journey's fixed header or effects preference.
 await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});
 const prefs=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers:{'X-TuneBox-Control':token},data:{revision:prefs.revision,patch:{setupCompleted:true,language:'en',prefs:{...prefs.prefs,startupAnimation:'off',visualizer:'off',muteVolume:muteLevel,volumePopupMs:6000}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.addInitScript(()=>{window.EventSource=class{constructor(path){if(path==='/api/events')window.tbState=this;}close(){}addEventListener(){}removeEventListener(){}};});
 await page.goto(url);await expect(page.locator('.m2-header-pull')).toBeVisible();
 const original=await(await page.request.get('/api/state')).json(),state={...original,mode:'music-assistant',musicAssistant:{...original.musicAssistant,status:connected?'connected':'disconnected',connected,controlEnabled:connected},outputVolume:{supported:true,softMuteSupported:true,sessionId,value:12,muted:false,setupRequired:false},controlTarget:{playerId:'all',revision:'a'.repeat(64)},playback:{...original.playback,connected,volume:100,capabilities:['volume_set','volume_mute']}};
 const f={state,calls:[],hold:null,muteDelay:0};
 await page.route('**/api/event',async route=>{const event=route.request().postDataJSON();f.calls.push(event);if(event.type==='next'&&f.hold)await f.hold;if(event.type==='volume'){state.outputVolume.value=event.value;state.outputVolume.muted=false;delete state.outputVolume.restoreValue;}if(event.type==='mute'){if(f.muteDelay)await new Promise(r=>setTimeout(r,f.muteDelay));if(event.value){state.outputVolume.restoreValue=state.outputVolume.value;state.outputVolume.value=Math.min(state.outputVolume.value,muteLevel);}else state.outputVolume.value=state.outputVolume.restoreValue??state.outputVolume.value;state.outputVolume.muted=event.value;}await route.fulfill({json:state});});
 await emit(page,state);return f;
}
test('MA outage and a missing local player do not disable local volume or mute',async({page})=>{
 // 3.28.5: slider and mute live in the volume pop-up on the wall panel.
 const f=await fixture(page,{connected:false}),footer=await openVolume(page),slider=footer.getByRole('slider',{name:'Volume',exact:true});
 await expect(slider).toHaveAttribute('aria-valuenow','12');await expect(slider).toHaveAttribute('aria-disabled','false');
 await slider.focus();await page.keyboard.press('ArrowRight');await expect(slider).toHaveAttribute('aria-valuenow','13');
 expect(f.calls.at(-1)).toEqual({type:'volume',value:13,outputId:sessionId,sourceId:null});
 await expect(footer.locator('.touch-volume-popup-mute')).toBeEnabled();await footer.locator('.touch-volume-popup-mute').click();await expect(footer.locator('.touch-volume-popup-mute')).toHaveAttribute('aria-pressed','true');
 expect(f.calls.at(-1)).toEqual({type:'mute',value:true,outputId:sessionId,sourceId:null});
});
test('a pending skip and changing group leave the amplifier controls usable and local',async({page})=>{
 const f=await fixture(page);let release;f.hold=new Promise(r=>release=r);
 const footer=page.locator('.m2-player');await footer.getByRole('button',{name:'Next track',exact:true}).click();
 await expect(footer.getByRole('button',{name:'Next track',exact:true})).toHaveAttribute('aria-busy','true');
 f.state.controlTarget={playerId:'remote',revision:'b'.repeat(64)};await emit(page,f.state);
 const popup=await openVolume(page),slider=popup.getByRole('slider',{name:'Volume',exact:true});await expect(slider).toHaveAttribute('aria-disabled','false');
 await slider.focus();await page.keyboard.press('ArrowLeft');await expect(slider).toHaveAttribute('aria-valuenow','11');
 await popup.locator('.touch-volume-popup-mute').click();await expect(popup.locator('.touch-volume-popup-mute')).toHaveAttribute('aria-pressed','true');
 expect(f.calls.filter(e=>['mute','volume'].includes(e.type)).every(e=>e.outputId===sessionId&&!e.target)).toBe(true);release();
});
test('a manager restart cancels an active drag and ignores its old reply',async({page})=>{
 const f=await fixture(page),slider=(await openVolume(page)).getByRole('slider',{name:'Volume',exact:true});
 let release;const gate=new Promise(r=>release=r),old=structuredClone(f.state);
 await page.route('**/api/event',async route=>{const event=route.request().postDataJSON();if(event.type!=='volume')return route.fallback();f.calls.push(event);await gate;await route.fulfill({json:old});});
 const b=await slider.boundingBox();await page.mouse.move(b.x+b.width*.2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width*.4,b.y+b.height/2);await expect.poll(()=>f.calls.length).toBe(1);
 f.state.outputVolume={...f.state.outputVolume,sessionId:'22222222-3333-4444-8555-666666666666',value:9};await emit(page,f.state);
 // SSE is rendered in a React transition. Observe the new manager before releasing the old reply.
 await expect(page.locator('.touch-volume-popup .touch-volume-slider')).toHaveAttribute('aria-valuenow','9');
 const oldReply=page.waitForResponse(r=>r.url().endsWith('/api/event')&&r.request().postDataJSON().type==='volume');
 await page.mouse.up();release();await (await oldReply).finished();
 await expect(page.locator('.touch-volume-popup .touch-volume-slider')).toHaveAttribute('aria-valuenow','9');expect(f.calls).toHaveLength(1);
});
for(const success of [true,false])test(`one-time volume setup ${success?'confirms the fixed input':'reports a failed handover'} and leaves local level at zero`,async({page})=>{
 const f=await fixture(page);f.state.outputVolume.setupRequired=true;await emit(page,f.state);
 let finish;const gate=new Promise(r=>finish=r);
 await page.route('**/api/output/setup',async route=>{
  expect(route.request().postDataJSON()).toEqual({confirmed:true});
  expect(route.request().headers()['x-tunebox-control']).toBeTruthy();
  f.state.outputVolume.value=0;await emit(page,f.state);await gate;
  f.state.outputVolume.setupRequired=!success;
  await route.fulfill({status:success?200:409,json:success?f.state:{error:'The fixed input could not be confirmed.',snapshot:f.state}});
 });
 await page.getByRole('button',{name:'Finish local volume setup',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Local amplifier volume',exact:true});
 await dialog.getByRole('button',{name:'Configure local volume',exact:true}).click();
 await expect(dialog.getByRole('button',{name:'Configuring local volume…',exact:true})).toHaveAttribute('aria-busy','true');finish();
 if(success){await expect(dialog).toContainText('TuneBox starts at volume 0.');await dialog.getByRole('button',{name:'Close',exact:true}).click();}
 else{await expect(dialog.getByRole('alert')).toHaveText('The fixed input could not be confirmed.');await dialog.getByRole('button',{name:'Later',exact:true}).click();}
 const slider=(await openVolume(page)).getByRole('slider',{name:'Volume',exact:true});await expect(slider).toHaveAttribute('aria-valuenow','0');await expect(slider).toHaveAttribute('aria-disabled','false');
});
test('mute shows a smooth descent to 2%; unmute restores the old level and a fresh drag cancels mute without jumping back',async({page})=>{
 const f=await fixture(page);await page.emulateMedia({reducedMotion:'no-preference'});await page.clock.install();
 const footer=await openVolume(page),slider=footer.getByRole('slider',{name:'Volume',exact:true}),mute=footer.locator('.touch-volume-popup-mute');
 f.muteDelay=750;await mute.click();await page.clock.runFor(225);
 const middle=Number(await slider.getAttribute('aria-valuenow'));expect(middle).toBeGreaterThan(2);expect(middle).toBeLessThan(12);
 await page.clock.runFor(300);await expect(slider).toHaveAttribute('aria-valuenow','2');await expect(mute).toHaveAttribute('aria-pressed','true');await expect(mute).toBeEnabled();
 f.muteDelay=0;await mute.click();await expect(slider).toHaveAttribute('aria-valuenow','12');await expect(mute).toHaveAttribute('aria-pressed','false');
 await mute.click();await page.clock.runFor(500);await expect(mute).toHaveAttribute('aria-pressed','true');await expect(mute).toBeEnabled();
 const start=f.calls.length,b=await slider.boundingBox();await page.mouse.move(b.x+16,b.y+b.height/2);await page.mouse.down();
 for(const x of [50,80,110]){await page.mouse.move(b.x+x,b.y+b.height/2);await page.clock.runFor(150);await expect(mute).toHaveAttribute('aria-pressed','false');}
 await page.mouse.up();const values=f.calls.slice(start).filter(e=>e.type==='volume').map(e=>e.value);
 expect(values.length).toBeGreaterThan(1);expect(values[0]).toBeLessThan(12);expect(values.at(-1)).toBeGreaterThan(values[0]);
 expect(f.calls.every(e=>e.outputId===sessionId&&!e.target)).toBe(true);
});
test('Playback exposes a persistent mute-level slider with 2% defaults and a 0% silence option',async({page})=>{
 const token=(await(await page.request.get('/api/updates')).json()).controlToken;
 await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});
 await page.goto(url);await chooseSettingsSection(page,'Volume',{open:true});const level=page.getByRole('slider',{name:'Muted volume',exact:true});
 await expect(level).toHaveValue('2');await level.fill('7');await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();
 expect((await(await page.request.get('/api/preferences')).json()).prefs.muteVolume).toBe(7);
 await level.fill('0');await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();expect((await(await page.request.get('/api/preferences')).json()).prefs.muteVolume).toBe(0);
 await page.getByRole('button',{name:'Restore defaults',exact:true}).click();await expect(level).toHaveValue('2');
 await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();expect((await(await page.request.get('/api/preferences')).json()).prefs.muteVolume).toBe(2);
});
