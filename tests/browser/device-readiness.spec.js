import {test,expect} from '@playwright/test';
import {openVolume} from './volume-helpers.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function token(page){return (await(await page.request.get('/api/updates')).json()).controlToken;}
test.beforeEach(async({page})=>{
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers:{'X-TuneBox-Control':await token(page)},data:{revision:p.revision,patch:{setupCompleted:true,language:'en',prefs:{...p.prefs,startupAnimation:'off',visualizer:'off',headerAutoHide:true}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
});
async function fakeStream(page){
 await page.addInitScript(()=>{window.EventSource=class{constructor(url){if(url==='/api/events')window.tbState=this;}close(){}addEventListener(){}removeEventListener(){}};});
}
async function emit(page,state){await page.evaluate(value=>window.tbState.onmessage({data:JSON.stringify(value)}),state);}

test('a confirmed reboot prepares local audio and waits for visible dimming before queuing',async({page})=>{
 await page.goto(url);await expect(page.locator('.m2-header-pull')).toBeVisible();
 const request=page.request.post('/api/device',{headers:{'X-TuneBox-Control':await token(page)},data:{command:'reboot',args:{confirmed:true}}});
 const surface=page.getByRole('status',{name:'Preparing TuneBox',exact:true});await expect(surface).toBeVisible();
 await expect(page.locator('#root')).toHaveJSProperty('inert',true);
 await expect(surface).toHaveAttribute('data-step','dimming',{timeout:15000});
 const response=await request;expect(response.ok()).toBe(true);expect((await response.json()).simulated).toBe(true);
 await expect(surface).toContainText('TuneBox is restarting…');expect((await(await page.request.get('/api/state')).json()).playback.playing).toBe(false);
 await surface.getByRole('button',{name:'Return to simulation',exact:true}).click();await expect(surface).not.toBeVisible();
});
test('queue growth and changed room graphs reveal the header with an updated queue count',async({page})=>{
 await fakeStream(page);await page.clock.install();await page.goto(url);await expect(page.locator('.m2-header-pull')).toBeVisible();
 await page.locator('.music2').dispatchEvent('pointerdown',{isPrimary:true,pointerType:'touch',bubbles:true});await page.locator('.music2').dispatchEvent('pointerup',{isPrimary:true,pointerType:'touch',bubbles:true}); // 3.28.9: the idle time starts with the first touch after a start
 const state=await(await page.request.get('/api/state')).json();state.playback.queueSize=5;state.playback.upcoming=5;await emit(page,state);await expect(page.getByLabel('Tracks in queue',{exact:true})).toHaveText('5');
 await page.clock.fastForward(6500);await expect(page.locator('.music2')).toHaveAttribute('data-header','hidden');
 state.playback.queueSize=8;state.playback.upcoming=8;await emit(page,state);await expect(page.locator('.music2')).toHaveAttribute('data-header','shown');await expect(page.getByLabel('Tracks in queue',{exact:true})).toHaveText('8');
 await page.clock.fastForward(6500);await expect(page.locator('.music2')).toHaveAttribute('data-header','hidden');
 state.controlTarget={playerId:'rivo',revision:'a'.repeat(64)};await emit(page,state);await expect(page.locator('.music2')).toHaveAttribute('data-header','shown');
});
test('a room change during a drag cancels the gesture and an old volume reply cannot restore the old room',async({page})=>{
 await fakeStream(page);await page.goto(url);await expect(page.locator('.m2-header-pull')).toBeVisible();
 const original=await(await page.request.get('/api/state')).json();
 const state={...original,mode:'music-assistant',musicAssistant:{...original.musicAssistant,connected:true,status:'connected',controlEnabled:true},controlTarget:{playerId:'tb',revision:'a'.repeat(64)},playback:{...original.playback,connected:true,volume:32,capabilities:['volume_set'],queueSize:11,upcoming:11}};
 await emit(page,state);let release;const gate=new Promise(r=>release=r),requests=[];
 await page.route('**/api/event',async r=>{const event=r.request().postDataJSON();if(event.type!=='volume')return r.continue();requests.push(event);await gate;await r.fulfill({json:state});});
 const popup=await openVolume(page);const slider=popup.getByRole('slider',{name:'Volume',exact:true});await expect(slider).toHaveAttribute('aria-disabled','false');const box=await slider.boundingBox();expect(box.y+box.height).toBeLessThanOrEqual(800);
 await expect(popup.getByRole('button',{name:'Mute',exact:true})).toHaveCount(0);
 await page.mouse.move(box.x+box.width*.32,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width*.44,box.y+box.height/2);
 await expect.poll(()=>requests.length).toBe(1);
 const changed={...state,controlTarget:{playerId:'rivo',revision:'b'.repeat(64)},playback:{...state.playback,queueSize:22,upcoming:22}};
 await emit(page,changed);await expect(page.getByLabel('Tracks in queue',{exact:true})).toHaveText('22');
 await page.mouse.move(box.x+box.width*.9,box.y+box.height/2);await page.mouse.up();release();
 await expect(page.getByLabel('Tracks in queue',{exact:true})).toHaveText('22');expect(requests).toHaveLength(1);expect(requests[0].target.playerId).toBe('tb');
});
