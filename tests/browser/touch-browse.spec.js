import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from './settings-helpers.js';
import {presets} from '../../shared/themes.js';
import {openVolume} from './volume-helpers.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
const outputId='11111111-2222-4333-8444-555555555555';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function fixture(page){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const prefs=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:prefs.revision,patch:{setupCompleted:true,language:'en',prefs:{...prefs.prefs,startupAnimation:'off',visualizer:'off',volumePopupMs:6000}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 const state=await(await page.request.get('/api/state')).json();state.mode='music-assistant';state.musicAssistant={...state.musicAssistant,connected:true,controlEnabled:true,volumeLimit:100};
 state.outputVolume={supported:true,sessionId:outputId,value:32,muted:false,setupRequired:false};state.controlTarget={playerId:'fixture-group',revision:'a'.repeat(64)};
 state.playback={...state.playback,connected:true,queueId:'fixture-group',radio:true,upcoming:5,capabilities:['volume_set','volume_mute']};state.playback.queue[0].mediaKey='a'.repeat(64);
 const items=Array.from({length:12},(_,i)=>({id:'touch-track-'+i,type:'track',name:'Music selection '+(i+1),artist:'Example artist',available:true})),f={state,headers,events:[],plays:[],queries:[],items};
 await page.addInitScript(()=>{window.EventSource=class{constructor(path){if(path==='/api/events')window.tbState=this;}close(){}addEventListener(){}removeEventListener(){}};});
 await page.route('**/api/state',r=>r.fulfill({json:state}));
 await page.route('**/api/preferences',async r=>{if(r.request().method()!=='POST')return r.continue();const response=await r.fetch(),data=await response.json();if(response.ok()){expect(data.settings.prefs).toBeTruthy();state.preferences=data.settings;}await r.fulfill({status:response.status(),json:response.ok()?{...data,snapshot:state}:data});});
 await page.route('**/api/library?*',async r=>{const params=Object.fromEntries(new URL(r.request().url()).searchParams);f.queries.push(params);const data=f.library?await f.library(params):{items:f.items,limit:12,hasMore:false};return r.fulfill({json:data});});
 await page.route('**/api/event',async r=>{const e=r.request().postDataJSON();f.events.push(e);if(e.type==='volume'){if(f.volumeGate)await f.volumeGate;state.outputVolume.value=e.value;}if(e.type==='mute')state.outputVolume.muted=e.value;await r.fulfill({json:state});});
 await page.route('**/api/library/play',async r=>{f.plays.push(r.request().postDataJSON());if(f.playGate)await f.playGate;await r.fulfill({json:state});});
 await page.goto(url);await expect(page.locator('.m2-player .touch-volume-step').first()).toBeVisible();return f;
}
const nav=(page,name)=>page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name,exact:true});
test('3.28.5: active radio leaves two large volume buttons, and the volume pop-up fits in every skin',async({page})=>{
 const f=await fixture(page);const footer=page.locator('.m2-player');
 await expect(footer.locator('.m2-mute')).toHaveCount(0);await expect(footer.locator('.track-radio-label')).toHaveText('Radio');await expect(footer.locator('.m2-keep-playing')).toHaveCount(0);
 for(const name of ['Volume down','Volume up']){const b=await footer.getByRole('button',{name,exact:true}).boundingBox();expect(b.width).toBeGreaterThanOrEqual(96);expect(b.height).toBeGreaterThanOrEqual(80);}
 for(const {id,name} of presets){
  await chooseSettingsSection(page,'Appearance',{open:true});await page.getByRole('button',{name,exact:true}).click();
  const save=page.getByRole('button',{name:'Save',exact:true});if(await save.count()&&await save.isEnabled()){const saved=page.waitForResponse(r=>r.url().endsWith('/api/preferences')&&r.request().method()==='POST');await save.click();expect((await saved).ok()).toBe(true);}
  await page.getByRole('button',{name:'Open Now Playing',exact:true}).click();await expect(page.locator('.music2')).toHaveAttribute('data-skin',id);expect(await footer.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  const popup=await openVolume(page),rail=popup.getByRole('slider',{name:'Volume',exact:true});expect((await rail.boundingBox()).width).toBeGreaterThanOrEqual(350);
  await rail.focus();await page.keyboard.press('End');await expect(rail).toHaveAttribute('aria-valuenow','100');
  const box=await popup.boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(1280);expect(await popup.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  await rail.press('Home');await page.mouse.click(1100,470);await expect(popup).toBeHidden();
 }
});
test('a pending 100 percent value shows its spinner inside the volume pop-up',async({page})=>{
 const f=await fixture(page);let finish;f.volumeGate=new Promise(r=>finish=r);
 try{const popup=await openVolume(page),rail=popup.getByRole('slider',{name:'Volume',exact:true});await rail.focus();await page.keyboard.press('End');await expect(rail).toHaveAttribute('aria-valuenow','100');await expect(popup.locator('.ui-spinner')).toBeVisible();expect(await popup.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);}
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
// 3.30.1: Music Assistant has no Discover tab (it repeated My music); My music still scrolls by touch.
test('My music scrolls by touch while its header and footer stay fixed and Discover is gone',async({page,browserName})=>{
 const f=await fixture(page);await expect(nav(page,'Discover')).toHaveCount(0);
 for(const name of ['My music']){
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
 const footer=page.locator('.m2-player');await footer.getByRole('button',{name:'Volume up',exact:true}).tap();await expect.poll(()=>f.events.length).toBe(1);expect(f.events[0]).toEqual({type:'volume',value:1,outputId,sourceId});
 await page.locator('.touch-volume-popup').getByRole('button',{name:'Mute',exact:true}).tap();await expect.poll(()=>f.events.length).toBe(2);expect(f.events[1]).toEqual({type:'mute',value:true,outputId,sourceId});
});
test('local mute stays available when the numeric amplifier level is temporarily unknown',async({page})=>{
 const f=await fixture(page);f.state.outputVolume.value=null;await page.evaluate(s=>window.tbState.onmessage({data:JSON.stringify(s)}),f.state);
 // 3.28.5: the volume buttons are disabled, so a direct mute button takes their place in the footer.
 const footer=page.locator('.m2-player');await expect(footer.getByRole('button',{name:'Volume up',exact:true})).toBeDisabled();
 const mute=footer.getByRole('button',{name:'Mute',exact:true});await expect(mute).toBeEnabled();await mute.tap();await expect.poll(()=>f.events.length).toBe(1);expect(f.events[0]).toEqual({type:'mute',value:true,outputId,sourceId:null});
});

test('browse position survives a slow collection round trip and a visit to Now Playing without scroll requests',async({page})=>{
 const f=await fixture(page);f.items=f.items.map((item,i)=>({...item,id:'album-'+i,type:'album'}));
 let finish;const gate=new Promise(r=>finish=r);
 f.library=async p=>{if(p.parent){await gate;return {items:[{id:'one-song',type:'track',name:'Collection song',available:true}],limit:12,hasMore:false};}return {items:f.items,limit:12,hasMore:false};};
 await nav(page,'My music').click();const results=page.locator('.live-library-results');await expect(results.locator('article')).toHaveCount(12);
 const selected=results.getByRole('button',{name:'Open Music selection 7',exact:true});await selected.scrollIntoViewIfNeeded();const top=await results.evaluate(e=>e.scrollTop);expect(top).toBeGreaterThan(100);const count=f.queries.length;
 await results.evaluate(e=>{e.scrollTop+=15;});await expect.poll(()=>results.evaluate(e=>e.scrollTop)).toBeGreaterThan(top);expect(f.queries).toHaveLength(count);
 const saved=await results.evaluate(e=>e.scrollTop);await selected.click();await expect(results).toHaveAttribute('aria-busy','true');finish();await expect(results.getByRole('button',{name:'Play track Collection song',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Back to library',exact:true}).click();await expect(results.locator('article')).toHaveCount(12);await expect.poll(async()=>Math.abs(await results.evaluate(e=>e.scrollTop)-saved)).toBeLessThan(3);
 await nav(page,'Now Playing').click();await nav(page,'My music').click();await expect(results.locator('article')).toHaveCount(12);await expect.poll(async()=>Math.abs(await results.evaluate(e=>e.scrollTop)-saved)).toBeLessThan(3);expect(f.plays).toEqual([]);
});
test('large music actions show their own wait, can be dismissed while pending and leave local volume usable',async({page})=>{
 const f=await fixture(page);await nav(page,'My music').click();await page.getByRole('button',{name:'More actions for Music selection 1',exact:true}).click();
 const menu=page.getByRole('dialog',{name:'Music actions',exact:true});await expect(menu).toBeVisible();await page.screenshot({path:test.info().outputPath('music-actions.png')});
 for(const name of ['Play now','Play next','Add to queue','Add to favorites']){const b=await menu.getByRole('button',{name,exact:true}).boundingBox();expect(b.height).toBeGreaterThanOrEqual(64);expect(b.y+b.height).toBeLessThanOrEqual(800);}
 let finish;f.playGate=new Promise(r=>finish=r);
 try{
  const next=menu.getByRole('button',{name:'Play next',exact:true});await next.click();await expect(next).toHaveAttribute('aria-busy','true');await expect(next.locator('.ui-spinner')).toBeVisible();await expect(menu.getByRole('button',{name:'Add to queue',exact:true})).toBeDisabled();
  await menu.getByRole('button',{name:'Close',exact:true}).click();await expect(menu).toHaveCount(0);await page.locator('.m2-player').getByRole('button',{name:'Volume down',exact:true}).tap();await expect.poll(()=>f.events.length).toBe(1);expect(f.events[0]).toEqual({type:'volume',value:31,outputId,sourceId:null});expect(f.plays).toEqual([{id:'touch-track-0',option:'next'}]);
 }finally{finish();f.playGate=null;}
 await expect(page.getByRole('button',{name:'More actions for Music selection 1',exact:true})).toBeEnabled();await page.getByRole('button',{name:'More actions for Music selection 1',exact:true}).click();await menu.getByRole('button',{name:'Add to queue',exact:true}).click();await expect(menu).toHaveCount(0);expect(f.plays.at(-1)).toEqual({id:'touch-track-0',option:'add'});
});
test('the music menu reports errors and still asks before replacing an existing queue',async({page})=>{
 const f=await fixture(page);await page.route('**/api/library/favorite',r=>r.fulfill({status:503,json:{error:'Music service is busy. Try again.'}}));
 await nav(page,'My music').click();const more=page.getByRole('button',{name:'More actions for Music selection 1',exact:true});await more.click();const menu=page.getByRole('dialog',{name:'Music actions',exact:true});await menu.getByRole('button',{name:'Add to favorites',exact:true}).click();await expect(menu.getByRole('alert')).toHaveText('Music service is busy. Try again.');await expect(menu.getByRole('button',{name:'Close',exact:true})).toBeEnabled();await menu.getByRole('button',{name:'Close',exact:true}).click();
 await page.route('**/api/library/play',r=>{const data=r.request().postDataJSON();f.plays.push(data);return r.fulfill(data.confirmReplace?{json:f.state}:{status:409,json:{code:'queue-not-empty',upcoming:3}});});
 await more.click();await menu.getByRole('button',{name:'Play now',exact:true}).click();await expect(menu).toHaveCount(0);const choice=page.getByRole('dialog',{name:'Music is waiting in the queue',exact:true});await expect(choice).toBeVisible();expect(f.plays).toEqual([{id:'touch-track-0',option:'replace'}]);await choice.getByRole('button',{name:'Cancel',exact:true}).click();await expect(choice).toHaveCount(0);expect(f.plays).toHaveLength(1);
 await more.click();await menu.getByRole('button',{name:'Play now',exact:true}).click();await choice.getByRole('button',{name:/^Replace the queue and play/}).click();await expect(page.locator('.music2')).toHaveAttribute('data-page','playing');expect(f.plays.at(-1)).toEqual({id:'touch-track-0',option:'replace',confirmReplace:true});
});
test('five deliberate music searches persist, can be reused and can be cleared without saving typing prefixes',async({page})=>{
 const f=await fixture(page);await nav(page,'Search').click();const keyboard=page.getByRole('dialog',{name:'Touch keyboard',exact:true});
 for(const q of ['old query','jazz','rock','classical','ambient','Miles Davis']){
  await expect(keyboard).toBeVisible();await keyboard.getByLabel('Keyboard entry',{exact:true}).fill(q);await keyboard.getByRole('button',{name:'Done typing',exact:true}).click();await page.getByRole('button',{name:'New search',exact:true}).click();
 }
 const expected=['Miles Davis','ambient','classical','rock','jazz'];expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('tunebox.search-history.v1')))).toEqual(expected);
 await keyboard.getByLabel('Keyboard entry',{exact:true}).fill('unused prefix');await page.keyboard.press('Escape');expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('tunebox.search-history.v1')))).toEqual(expected);
 await page.reload();await nav(page,'Search').click();await expect(keyboard.getByRole('group',{name:'Recent searches',exact:true})).toBeVisible();await expect(keyboard.getByRole('button',{name:/^Search for /})).toHaveCount(5);for(const b of await keyboard.locator('.keyboard-history-list button').all()){const icon=await b.locator('.tb-icon').boundingBox(),text=await b.locator('strong').boundingBox(),box=await b.boundingBox();expect(icon.x+icon.width).toBeLessThan(text.x);expect(text.y+text.height).toBeLessThanOrEqual(box.y+box.height);}await page.screenshot({path:test.info().outputPath('recent-searches.png')});
 await keyboard.getByRole('button',{name:'Search for ambient',exact:true}).click();await expect(keyboard.getByLabel('Keyboard entry',{exact:true})).toHaveValue('ambient');await expect.poll(()=>f.queries.at(-1)?.q).toBe('ambient');await expect(keyboard).toBeVisible();
 await keyboard.getByLabel('Keyboard entry',{exact:true}).fill('');await keyboard.getByRole('button',{name:'Clear recent searches',exact:true}).click();await expect(keyboard.getByRole('group',{name:'Recent searches',exact:true})).toHaveCount(0);expect(await page.evaluate(()=>localStorage.getItem('tunebox.search-history.v1'))).toBeNull();
});
test('3.29.2: fast typing redraws only the keyboard and asks once for the word that was typed',async({page})=>{
 const f=await fixture(page);await nav(page,'Search').click();const keyboard=page.getByRole('dialog',{name:'Touch keyboard',exact:true});await expect(keyboard).toBeVisible();
 const before=f.queries.length;for(const k of 'miles')await keyboard.locator('.tk-panel button.tk-key').filter({hasText:new RegExp('^'+k+'$')}).first().dispatchEvent('pointerdown',{button:0,pointerId:1,isPrimary:true});
 await expect(keyboard.getByLabel('Keyboard entry',{exact:true})).toHaveValue('miles');
 await expect.poll(()=>f.queries.slice(before).filter(q=>q.q).map(q=>q.q)).toEqual(['miles']);
 const first=keyboard.getByRole('region',{name:'Music suggestions',exact:true}).getByRole('button').first();await expect(first).toBeEnabled();
 await page.keyboard.press('Escape');await expect(page.getByRole('textbox',{name:'Search music',exact:true})).toHaveValue('miles');
});
test('stale suggestions cannot play while the new query waits and every single volume tap is one percent',async({page})=>{
 const f=await fixture(page);await nav(page,'Search').click();const keyboard=page.getByRole('dialog',{name:'Touch keyboard',exact:true}),input=keyboard.getByLabel('Keyboard entry',{exact:true});await input.fill('first');const first=keyboard.getByRole('region',{name:'Music suggestions',exact:true}).getByRole('button').first();await expect(first).toBeEnabled();
 let finish;const gate=new Promise(r=>finish=r);f.library=async p=>{await gate;return {items:f.items.map(item=>({...item,name:'New result '+item.id})),hasMore:false,limit:12};};
 try{await input.fill('second');await expect(first).toBeDisabled();await expect(keyboard.getByRole('status')).toContainText('Searching');expect(f.plays).toEqual([]);}finally{finish();}
 await expect(first).toBeEnabled();await expect(first).toContainText('New result');await page.keyboard.press('Escape');
 const footer=page.locator('.m2-player');await footer.getByRole('button',{name:'Volume up',exact:true}).tap();await expect.poll(()=>f.events.length).toBe(1);expect(f.events[0].value).toBe(33);await footer.getByRole('button',{name:'Volume down',exact:true}).tap();await expect.poll(()=>f.events.length).toBe(2);expect(f.events[1].value).toBe(32);
});
test('holding fine volume repeats to the safe ceiling, then requires another deliberate tap',async({page})=>{
 const f=await fixture(page);f.state.outputVolume.value=58;await page.evaluate(s=>window.tbState.onmessage({data:JSON.stringify(s)}),f.state);
 const footer=page.locator('.m2-player'),plus=footer.getByRole('button',{name:'Volume up',exact:true}),b=await plus.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
 try{await expect.poll(()=>f.state.outputVolume.value).toBe(60);await expect(page.locator('.touch-volume-popup-note')).toContainText('only step by step');await page.waitForTimeout(300);expect(f.events.filter(e=>e.type==='volume').map(e=>e.value)).toEqual([59,60]);}finally{await page.mouse.up();}
 await plus.tap();await expect.poll(()=>f.state.outputVolume.value).toBe(61);expect(f.events.at(-1)).toEqual({type:'volume',value:61,outputId,sourceId:null});
});

async function emitFooter(page,f){await page.evaluate(s=>window.tbState.onmessage({data:JSON.stringify(s)}),f.state);}
async function readableFooterStatus(page,text){
 const footer=page.locator('.m2-player'),status=footer.locator('.touch-volume-status');await expect(status).toHaveText(text);
 const box=await status.boundingBox(),bounds=await footer.boundingBox(),readout=await footer.locator('.touch-volume-step').first().boundingBox();expect(box.y).toBeGreaterThanOrEqual(bounds.y);expect(box.y+box.height).toBeLessThanOrEqual(readout.y+1);
 expect(await status.evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(22);expect(await status.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 expect(await status.evaluate(e=>getComputedStyle(e).color)).toBe(await page.locator('.music2').evaluate(e=>getComputedStyle(e).color));
}
async function footerLanguage(page,f,language){
 const p=await(await page.request.get('/api/preferences')).json(),r=await page.request.post('/api/preferences',{headers:f.headers,data:{revision:p.revision,patch:{language}}});expect(r.ok()).toBe(true);f.state.preferences=(await r.json()).settings;await emitFooter(page,f);await expect(page.locator('html')).toHaveAttribute('lang',language);
}
test('FOOTER shows no percentage and no idle caption in every skin, and the pop-up slider stays wide',async({page})=>{
 const f=await fixture(page),footer=page.locator('.m2-player');
 for(const {id,name} of presets){
  await chooseSettingsSection(page,'Appearance',{open:true});await page.getByRole('button',{name,exact:true}).click();const save=page.getByRole('button',{name:'Save',exact:true});if(await save.count()&&await save.isEnabled())await save.click();await page.getByRole('button',{name:'Open Now Playing',exact:true}).click();await expect(page.locator('.music2')).toHaveAttribute('data-skin',id);
  for(const value of [32,100]){f.state.outputVolume.value=value;await emitFooter(page,f);await expect(footer.locator('.touch-volume-readout')).toHaveCount(0);await expect(footer.locator('.touch-volume-status')).toBeEmpty();
   const popup=await openVolume(page),slider=popup.getByRole('slider',{name:'Volume',exact:true});await expect(slider).toHaveAttribute('aria-valuenow',String(value));expect((await slider.boundingBox()).width).toBeGreaterThanOrEqual(350);await page.mouse.click(1100,470);await expect(popup).toBeHidden();}
 }
 await page.screenshot({path:test.info().outputPath('footer-idle.png')});
});
test('FOOTER shows pending volume feedback in the pop-up on a stationary slider and clears it after acknowledgement',async({page})=>{
 const f=await fixture(page),footer=page.locator('.m2-player'),popup=await openVolume(page),slider=popup.getByRole('slider',{name:'Volume',exact:true}),before=await slider.boundingBox();let finish;f.volumeGate=new Promise(r=>finish=r);
 try{await slider.press('ArrowRight');await expect(popup.locator('.ui-spinner')).toBeVisible();expect(await slider.boundingBox()).toEqual(before);await expect(footer.locator('.touch-volume-status')).toBeEmpty();expect(f.events).toEqual([{type:'volume',value:33,outputId,sourceId:null}]);await page.screenshot({path:test.info().outputPath('footer-adjusting.png')});}
 finally{finish();}
 await expect(popup.locator('.ui-spinner')).toHaveCount(0);expect(await slider.boundingBox()).toEqual(before);
});
test('FOOTER keeps mute, unknown-level and return-to-music text readable in English and Dutch',async({page})=>{
 const f=await fixture(page),footer=page.locator('.m2-player');
 for(const language of ['en','nl']){
  await footerLanguage(page,f,language);f.state.outputVolume.muted=true;await emitFooter(page,f);await readableFooterStatus(page,language==='nl'?'Gedempt':'Muted');await footer.screenshot({path:test.info().outputPath('footer-muted-'+language+'.png')});
  f.state.outputVolume.muted=false;f.state.outputVolume.value=null;await emitFooter(page,f);await readableFooterStatus(page,language==='nl'?'Niet beschikbaar':'Unavailable');f.state.outputVolume.value=32;await emitFooter(page,f);
 }
 await footerLanguage(page,f,'en');await nav(page,'My music').click();const summary=footer.locator('.m2-current');await expect(summary).toBeVisible();for(const [selector,min] of [['.m2-return',22],['strong',24],[':scope>span:last-child>small',20]])expect(await summary.locator(selector).evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(min);expect(await footer.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
});
test('FOOTER player errors use a readable scrollable line without covering controls or disabling local volume',async({page})=>{
 const f=await fixture(page),footer=page.locator('.m2-player'),error='The queue changed. Choose a track again. '+('This is a longer service explanation. '.repeat(8));
 f.state.outputVolume.muted=true;await emitFooter(page,f);await page.route('**/api/event',async r=>{if(r.request().postDataJSON().type!=='next')return r.fallback();await r.fulfill({status:409,json:{error}});});
 await footer.getByRole('button',{name:'Next track',exact:true}).click();const status=footer.locator('.m2-player-status');await expect(status).toHaveText(error.trim());expect(await status.evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(22);await readableFooterStatus(page,'Muted');
 const b=await status.boundingBox(),controls=await footer.locator('.m2-transport').boundingBox(),bounds=await footer.boundingBox();expect(b.y).toBeGreaterThanOrEqual(controls.y+controls.height);expect(b.y+b.height).toBeLessThanOrEqual(bounds.y+bounds.height+1);expect(await status.evaluate(e=>e.scrollWidth>e.clientWidth)).toBe(true);await status.evaluate(e=>e.scrollLeft=e.scrollWidth);await expect.poll(()=>status.evaluate(e=>e.scrollLeft)).toBeGreaterThan(100);
 await footer.getByRole('button',{name:'Volume down',exact:true}).tap();await expect.poll(()=>f.events.filter(e=>e.type==='volume').length).toBe(1);expect(f.events.find(e=>e.type==='volume')).toEqual({type:'volume',value:31,outputId,sourceId:null});
});
