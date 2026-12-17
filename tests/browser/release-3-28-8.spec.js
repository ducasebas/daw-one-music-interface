import {test,expect,devices} from '@playwright/test';
import {remoteView} from '../../server/remote-control.js';
// 3.28.8 (owner, 8 December 2026): a docked touch keyboard that slides up and blurs everything except the field,
// typing on touch-down with clear feedback; the header and footer stay while a finger is on the screen; and a
// phone remote in the TuneBox style with tabs, scrubbing, the queue, track radio and playback information.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
async function setup(page,prefs={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',headerHideSeconds:5,...prefs}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
}
const press=async(page,locator,ms=60)=>{const b=await locator.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.waitForTimeout(ms);await page.mouse.up();};

test.describe('wall panel',()=>{
 test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
 test('the keyboard docks at the bottom, blurs the rest and types on touch-down with a key preview',async({page})=>{
  await setup(page,{footerAutoHide:0});
  await page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name:'Search',exact:true}).click();
  const kb=page.getByRole('dialog',{name:'Touch keyboard',exact:true}),entry=kb.getByLabel('Keyboard entry',{exact:true});
  await expect(kb).toBeVisible();
  // Full screen veil with blur; the key panel sits against the bottom edge, full width.
  expect(await kb.evaluate(d=>getComputedStyle(d).backdropFilter)).toContain('blur');
  const panel=await kb.locator('.tk-panel').boundingBox();expect(panel.y+panel.height).toBeGreaterThan(795);expect(panel.width).toBeGreaterThan(1200);
  // Keys are big enough for a finger.
  const key=await kb.getByRole('button',{name:'Key q',exact:true}).boundingBox();expect(key.width).toBeGreaterThan(90);expect(key.height).toBeGreaterThan(55);
  // Typing happens on pointer-down and shows a bubble while the finger is on the key.
  const g=kb.getByRole('button',{name:'Key g',exact:true});const b=await g.boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
  await expect(entry).toHaveValue('g');await expect(g).toHaveAttribute('data-down');await expect(g).toHaveAttribute('data-preview','g');
  await page.mouse.up();await expect(g).not.toHaveAttribute('data-down');
  // Shift gives one capital, then lower case again.
  await press(page,kb.getByRole('button',{name:'Shift',exact:true}));await press(page,kb.getByRole('button',{name:'Key o',exact:true}));await press(page,kb.getByRole('button',{name:'Key o',exact:true}));
  await expect(entry).toHaveValue('gOo');
  // Holding backspace keeps deleting.
  await press(page,kb.getByRole('button',{name:'Backspace',exact:true}),900);await expect(entry).toHaveValue('');
  await press(page,kb.getByRole('button',{name:'Key a',exact:true}));
  await kb.getByRole('button',{name:'Done typing',exact:true}).click();await expect(kb).toHaveCount(0);
  await expect(page.getByLabel('Search music',{exact:true})).toHaveValue('a');
 });
 test('a double tap on Shift locks capitals and a tap on the blurred area closes the keyboard',async({page})=>{
  await setup(page,{footerAutoHide:0});
  await page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name:'Search',exact:true}).click();
  const kb=page.getByRole('dialog',{name:'Touch keyboard',exact:true}),entry=kb.getByLabel('Keyboard entry',{exact:true}),shift=kb.getByRole('button',{name:'Shift',exact:true});
  await press(page,shift,30);await page.waitForTimeout(60);await press(page,shift,30);
  await expect(shift).toHaveAttribute('data-caps');
  for(const k of ['a','b'])await press(page,kb.getByRole('button',{name:'Key '+k,exact:true}));
  await expect(entry).toHaveValue('AB');
  // The blurred area above the field is not a button: tapping it closes.
  const field=await kb.locator('.keyboard-entry').boundingBox();expect(field.y).toBeGreaterThan(120);
  await page.mouse.click(20,60);await expect(kb).toHaveCount(0);
 });
 test('the header and footer stay while a finger is down and hide again after it lifts',async({page})=>{
  await setup(page,{footerAutoHide:5});
  const shell=page.locator('.music2');
  await expect(shell).toHaveAttribute('data-footer','shown');await expect(page.locator('.m2-header-pull')).toBeVisible();
  await page.mouse.move(640,420);await page.mouse.down();
  await page.waitForTimeout(7500);
  await expect(shell).toHaveAttribute('data-footer','shown');await expect(shell).not.toHaveAttribute('data-header','hidden');
  await page.mouse.up();
  await expect(shell).toHaveAttribute('data-footer','hidden',{timeout:9000});await expect(shell).toHaveAttribute('data-header','hidden',{timeout:9000});
  // 3.28.12 (owner): a touch in the content (or flipping the album) no longer brings hidden bars back; only a deliberate
  // pull or edge tap does.
  await page.mouse.move(640,420);await page.mouse.down();await page.waitForTimeout(400);
  await expect(shell).toHaveAttribute('data-footer','hidden');await expect(shell).toHaveAttribute('data-header','hidden');
  await page.mouse.up();
  await page.getByRole('button',{name:'Show player controls',exact:true}).click();await expect(shell).toHaveAttribute('data-footer','shown');await expect(shell).toHaveAttribute('data-header','hidden');
 });
});

test('the phone remote has tabs, scrubs, shows the queue and playback information, and starts track radio',async({browser})=>{
 const ctx=await browser.newContext({...devices['iPhone 13'],browserName:undefined,defaultBrowserType:undefined,baseURL:'http://127.0.0.1:5173',reducedMotion:'reduce'});const page=await ctx.newPage();
 const queue=[{title:'Holocene',artist:'Bon Iver',duration:337,mediaKey:'library://track/1'},{title:'Towers',artist:'Bon Iver',duration:188},{title:'Perth',artist:'Bon Iver',duration:262}];
 const view=remoteView({mode:'music-assistant',musicAssistant:{status:'connected',volumeLimit:40},prefs:{},playback:{connected:true,playing:true,volume:20,index:0,position:60,duration:337,capabilities:['seek'],queue}},{});
 const events=[],radios=[];
 await page.route('**/api/remote/session',r=>r.fulfill({json:{paired:true,name:'Guest'}}));
 await page.route('**/api/remote/events',r=>r.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify(view)+'\n\n'}));
 await page.route('**/api/remote/event',r=>{events.push(r.request().postDataJSON());return r.fulfill({json:view});});
 await page.route('**/api/remote/radio',r=>{const b=r.request().postDataJSON();radios.push(b);if(!b.confirmReplace)return r.fulfill({status:409,json:{error:'waiting',code:'queue-not-empty',upcoming:2}});return r.fulfill({json:view});});
 await page.goto('/remote.html');
 const tabs=page.getByRole('navigation',{name:'Remote sections'});
 for(const name of [/^Now Playing$/,/^Queue/,/^Search$/,/^More$/])await expect(tabs.getByRole('button',{name})).toBeVisible();
 await expect(tabs.getByRole('button',{name:'Now Playing',exact:true})).toHaveAttribute('aria-current','page');
 // Scrubbing sends one seek when the finger lifts.
 const seek=page.getByRole('slider',{name:'Track position'});await expect(seek).toBeVisible();
 await seek.focus();await page.keyboard.press('ArrowRight');
 await expect.poll(()=>events.filter(e=>e.type==='seek').length).toBe(1);expect(events.find(e=>e.type==='seek').position).toBeGreaterThan(60);
 // Track radio asks first when songs are waiting.
 await page.getByRole('button',{name:'Start track radio',exact:true}).click();
 const ask=page.getByRole('dialog',{name:'Music is waiting in the queue'});await ask.getByRole('button',{name:'Replace and start track radio',exact:true}).click();
 await expect.poll(()=>radios.map(r=>r.confirmReplace)).toEqual([false,true]);
 // Playback information as a bottom sheet.
 await page.getByRole('button',{name:'Playback information',exact:true}).click();
 const info=page.getByRole('dialog',{name:'Playback information'});for(const label of ['Source','Track radio','Keep playing','Volume','Queue','Software'])await expect(info.locator('dt',{hasText:label}).first()).toBeVisible();
 await page.keyboard.press('Escape');await expect(info).toHaveCount(0);
 // Queue tab with a badge for the waiting songs.
 await expect(tabs.getByRole('button',{name:/Queue/})).toContainText('2');
 await tabs.getByRole('button',{name:/^Queue/}).click();
 const list=page.getByRole('region',{name:'Queue',exact:true});await expect(list).toContainText('Towers');await expect(list).toContainText('Perth');
 // The tab survives a reload.
 await page.reload();await expect(page.getByRole('navigation',{name:'Remote sections'}).getByRole('button',{name:/^Queue/})).toHaveAttribute('aria-current','page');
 await ctx.close();
});
