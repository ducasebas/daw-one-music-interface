import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from './settings-helpers.js';
import {presets} from '../../shared/themes.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
const outputId='11111111-2222-4333-8444-555555555555';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function fixture(page){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const prefs=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:prefs.revision,patch:{setupCompleted:true,language:'en',prefs:{...prefs.prefs,startupAnimation:'off',visualizer:'off'}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 const state=await(await page.request.get('/api/state')).json();state.mode='music-assistant';state.musicAssistant={...state.musicAssistant,connected:true,controlEnabled:true,volumeLimit:100};
 state.outputVolume={supported:true,sessionId:outputId,value:32,muted:false,setupRequired:false};state.controlTarget={playerId:'fixture-group',revision:'a'.repeat(64)};
 state.playback={...state.playback,connected:true,queueId:'fixture-group',radio:true,upcoming:5,capabilities:['volume_set','volume_mute']};state.playback.queue[0].mediaKey='a'.repeat(64);
 const f={state,events:[],plays:[],queries:[]},items=Array.from({length:12},(_,i)=>({id:'touch-track-'+i,type:'track',name:'Music selection '+(i+1),artist:'Example artist',available:true}));
 await page.addInitScript(()=>{window.EventSource=class{constructor(path){if(path==='/api/events')window.tbState=this;}close(){}addEventListener(){}removeEventListener(){}};});
 await page.route('**/api/state',r=>r.fulfill({json:state}));
 await page.route('**/api/preferences',async r=>{if(r.request().method()!=='POST')return r.continue();const response=await r.fetch(),data=await response.json();if(response.ok()){expect(data.settings.prefs).toBeTruthy();state.preferences=data.settings;}await r.fulfill({status:response.status(),json:response.ok()?{...data,snapshot:state}:data});});
 await page.route('**/api/library?*',r=>{f.queries.push(Object.fromEntries(new URL(r.request().url()).searchParams));return r.fulfill({json:{items,limit:12,hasMore:false}});});
 await page.route('**/api/event',async r=>{const e=r.request().postDataJSON();f.events.push(e);if(e.type==='volume'){if(f.volumeGate)await f.volumeGate;state.outputVolume.value=e.value;}if(e.type==='mute')state.outputVolume.muted=e.value;await r.fulfill({json:state});});
 await page.route('**/api/library/play',async r=>{f.plays.push(r.request().postDataJSON());if(f.playGate)await f.playGate;await r.fulfill({json:state});});
 await page.goto(url);await expect(page.locator('.touch-volume-slider')).toBeVisible();return f;
}
const nav=(page,name)=>page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name,exact:true});
test('active radio and keep playing leave a precise footer rail without shrinking the step targets',async({page})=>{
 const f=await fixture(page);const footer=page.locator('.m2-player');
 await expect(footer.locator('.m2-mute')).toHaveCount(0);await expect(footer.locator('.track-radio-label')).toHaveText('Radio');
 const slider=await footer.getByRole('slider',{name:'Volume',exact:true}).boundingBox();expect(slider.width).toBeGreaterThanOrEqual(350);
 for(const name of ['Volume down','Volume up']){const b=await footer.getByRole('button',{name,exact:true}).boundingBox();expect(b.width).toBeGreaterThanOrEqual(80);expect(b.height).toBeGreaterThanOrEqual(76);}
 const readout=await footer.locator('.touch-volume-readout').boundingBox();expect(readout.width).toBeLessThanOrEqual(80);expect(slider.x-readout.x-readout.width).toBeLessThanOrEqual(12);
 for(const {id,name} of presets){
  await chooseSettingsSection(page,'Appearance',{open:true});await page.getByRole('button',{name,exact:true}).click();
  const save=page.getByRole('button',{name:'Save',exact:true});if(await save.count()&&await save.isEnabled()){const saved=page.waitForResponse(r=>r.url().endsWith('/api/preferences')&&r.request().method()==='POST');await save.click();expect((await saved).ok()).toBe(true);}
  await page.getByRole('button',{name:'Open Now Playing',exact:true}).click();await expect(page.locator('.music2')).toHaveAttribute('data-skin',id);expect(await footer.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  const rail=footer.getByRole('slider',{name:'Volume',exact:true});await rail.focus();await page.keyboard.press('End');await expect(rail).toHaveAttribute('aria-valuenow','100');expect(await footer.locator('.touch-volume-readout').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 }
});
test('a pending 100 percent value keeps its number and spinner within the readout',async({page})=>{
 const f=await fixture(page);let finish;f.volumeGate=new Promise(r=>finish=r);
 try{const rail=page.getByRole('slider',{name:'Volume',exact:true});await rail.focus();await page.keyboard.press('End');const readout=page.locator('.m2-player .touch-volume-readout');await expect(rail).toHaveAttribute('aria-valuenow','100');await expect(readout.locator('.ui-spinner')).toBeVisible();expect(await readout.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);}
 finally{finish();await page.unrouteAll({behavior:'wait'});}
});
test('two actual fingers mute once without sending any volume or group command',async({page,browserName})=>{
 test.skip(browserName!=='chromium','Native multitouch is supplied by Chromium CDP; the engine-independent controller is also unit-tested.');
 const f=await fixture(page),footer=page.locator('.m2-player'),minus=await footer.getByRole('button',{name:'Volume down',exact:true}).boundingBox(),plus=await footer.getByRole('button',{name:'Volume up',exact:true}).boundingBox(),cdp=await page.context().newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:minus.x+minus.width/2,y:minus.y+minus.height/2},{id:2,x:plus.x+plus.width/2,y:plus.y+plus.height/2}]});
 await expect(footer.locator('.touch-volume')).toHaveAttribute('data-mute-holding','true');
 await expect(footer.getByRole('button',{name:'Unmute',exact:true})).toHaveAttribute('aria-pressed','true');await page.waitForTimeout(800);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
 expect(f.events).toEqual([{type:'mute',value:true,outputId,sourceId:null}]);
 await footer.getByRole('button',{name:'Unmute',exact:true}).click();expect(f.events.at(-1)).toEqual({type:'mute',value:false,outputId,sourceId:null});
});
test('an unfinished chord, source change or remote mute cancel the hold without a step or stale unmute',async({page,browserName})=>{
 test.skip(browserName!=='chromium','Uses the native Chromium multitouch protocol.');
 const f=await fixture(page),footer=page.locator('.m2-player'),cdp=await page.context().newCDPSession(page);
 const points=await Promise.all(['Volume down','Volume up'].map(async(name,i)=>{const b=await footer.getByRole('button',{name,exact:true}).boundingBox();return {id:i+1,x:b.x+b.width/2,y:b.y+b.height/2};}));
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});await page.waitForTimeout(200);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(650);expect(f.events).toEqual([]);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});f.state.outputVolume.sessionId='22222222-3333-4444-8555-666666666666';await page.evaluate(s=>window.tbState.onmessage({data:JSON.stringify(s)}),f.state);
 await page.waitForTimeout(750);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});expect(f.events).toEqual([]);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});f.state.outputVolume.muted=true;await page.evaluate(s=>window.tbState.onmessage({data:JSON.stringify(s)}),f.state);
 await page.waitForTimeout(750);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();expect(f.events).toEqual([]);await expect(footer.getByRole('button',{name:'Unmute',exact:true})).toHaveAttribute('aria-pressed','true');
});
test('Discover and My music scroll by touch while their header and footer stay fixed',async({page,browserName})=>{
 const f=await fixture(page);
 for(const name of ['Discover','My music']){
  await nav(page,name).click();await expect(page.locator('.m2-heading')).toHaveCount(0);await expect(page.locator('.live-media-grid article')).toHaveCount(12);
  expect(f.queries.at(-1).pageSize).toBe('12');const results=page.locator('.live-library-results'),before=await page.locator('.m2-player').boundingBox();
  expect(await results.evaluate(e=>e.scrollHeight>e.clientHeight+150)).toBe(true);
  const box=await results.boundingBox();
  if(browserName==='chromium'){
   const cdp=await page.context().newCDPSession(page),x=box.x+box.width*.5,y=box.y+box.height-35;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x,y}]});
   for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x,y:y-i*35}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
  }else{await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.wheel(0,350);}
  await expect.poll(()=>results.evaluate(e=>e.scrollTop)).toBeGreaterThan(100);expect(f.plays).toEqual([]);expect(await page.locator('.m2-player').boundingBox()).toEqual(before);
 }
});
test('the query stays above suggestions and a whole suggestion plays its song directly',async({page})=>{
 const f=await fixture(page);await nav(page,'Search').click();await expect(page.locator('.m2-heading')).toHaveCount(0);
 const keyboard=page.getByRole('dialog',{name:'Touch keyboard',exact:true});await expect(keyboard.getByRole('heading')).toHaveCount(0);
 await keyboard.getByLabel('Keyboard entry',{exact:true}).fill('music');const suggestions=keyboard.getByRole('region',{name:'Music suggestions',exact:true});await expect(suggestions.getByRole('button')).toHaveCount(6);
 const query=await keyboard.locator('.keyboard-entry').boundingBox(),list=await suggestions.boundingBox(),keys=await keyboard.locator('.keyboard-keys').boundingBox();
 expect(query.height).toBeGreaterThanOrEqual(60);expect(query.y+query.height).toBeLessThanOrEqual(list.y);expect(list.y+list.height).toBeLessThanOrEqual(keys.y+1);expect(keys.y+keys.height).toBeLessThanOrEqual(800);
 await suggestions.getByRole('button').first().tap();await expect.poll(()=>f.plays.length).toBe(1);expect(f.plays[0]).toEqual({id:'touch-track-0',option:'replace'});await expect(page.locator('.music2')).toHaveAttribute('data-page','playing');
});
test('a result row plays directly with immediate pending feedback instead of a separate Play target',async({page})=>{
 const f=await fixture(page);await nav(page,'Search').click();const keyboard=page.getByRole('dialog',{name:'Touch keyboard',exact:true});await keyboard.getByLabel('Keyboard entry',{exact:true}).fill('music');await keyboard.getByRole('button',{name:'Done typing',exact:true}).click();
 let finish;f.playGate=new Promise(r=>finish=r);const row=page.getByRole('button',{name:'Play track Music selection 1',exact:true});await row.tap();await expect(row).toHaveAttribute('aria-busy','true');expect(f.plays).toEqual([{id:'touch-track-0',option:'replace'}]);finish();await expect(page.locator('.music2')).toHaveAttribute('data-page','playing');
});
test('Bluetooth keeps local HAT volume and mute available while Music Assistant is disconnected',async({page})=>{
 const f=await fixture(page),sourceId='33333333-4444-4555-8666-777777777777';f.state.musicAssistant.connected=false;f.state.outputVolume.value=0;
 f.state.bluetooth={...f.state.bluetooth,available:true,active:true,sessionId:sourceId,devices:[{address:'00:11:22:33:44:55',name:'Test phone',connected:true,status:'playing',controls:true,title:'Bluetooth music'}]};
 await page.evaluate(s=>window.tbState.onmessage({data:JSON.stringify(s)}),f.state);await expect(page.locator('.bluetooth-playing')).toContainText('Test phone');
 const footer=page.locator('.m2-player');await footer.getByRole('button',{name:'Volume up',exact:true}).tap();await expect.poll(()=>f.events.length).toBe(1);expect(f.events[0]).toEqual({type:'volume',value:5,outputId,sourceId});
 await footer.getByRole('button',{name:'Mute',exact:true}).tap();await expect.poll(()=>f.events.length).toBe(2);expect(f.events[1]).toEqual({type:'mute',value:true,outputId,sourceId});
});
test('local mute stays available when the numeric amplifier level is temporarily unknown',async({page})=>{
 const f=await fixture(page);f.state.outputVolume.value=null;await page.evaluate(s=>window.tbState.onmessage({data:JSON.stringify(s)}),f.state);
 const footer=page.locator('.m2-player');await expect(footer.getByRole('slider',{name:'Volume',exact:true})).toHaveAttribute('aria-disabled','true');
 const mute=footer.getByRole('button',{name:'Mute',exact:true});await expect(mute).toBeEnabled();await mute.tap();await expect.poll(()=>f.events.length).toBe(1);expect(f.events[0]).toEqual({type:'mute',value:true,outputId,sourceId:null});
});
