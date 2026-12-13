import {test,expect} from '@playwright/test';
import {openSettingsCategories} from './settings-helpers.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function openSettings(page,name){await page.locator('.m2-header').getByRole('button',{name:'Settings',exact:true}).click();if(name)await page.getByRole('navigation',{name:'Settings categories'}).getByRole('button',{name,exact:true}).click();}
async function prepare(page){const token=(await(await page.request.get('/api/updates')).json()).controlToken;await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers:{'X-TuneBox-Control':token},data:{revision:p.revision,patch:{prefs:{...p.prefs,startupAnimation:'off'}}}});await page.request.post('/api/scenario',{data:{name:'Playback'}});}
test.beforeEach(async({page})=>prepare(page));
test.afterEach(async({page})=>{const token=(await(await page.request.get('/api/updates')).json()).controlToken;await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});});
test('six centred music destinations, larger controls, no header temperature or redundant back arrow',async({page})=>{
 await page.goto(url);const nav=page.getByRole('navigation',{name:'Music navigation'});
 for(const name of ['Now Playing','Discover','My music','Search','Queue','Rooms'])await expect(nav.getByRole('button',{name,exact:true})).toBeVisible();
 await expect(page.locator('.music2')).toHaveAttribute('data-page','playing');await expect(page.locator('.m2-back')).toHaveCount(0);await expect(page.locator('.header-temperature')).toHaveCount(0);
 const brand=await page.locator('.m2-brand').boundingBox(),bounds=await nav.boundingBox(),network=await page.locator('.m2-network').boundingBox();expect(bounds.x).toBeGreaterThanOrEqual(brand.x+brand.width);expect(bounds.x+bounds.width).toBeLessThanOrEqual(network.x+1);
 await expect(page.locator('.m2-header').getByRole('button',{name:'Settings',exact:true})).toBeInViewport();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(1280);
 await page.locator('.m2-brand').click();await expect(page.locator('.music2')).toHaveAttribute('data-page','playing');await page.screenshot({path:'test-results/appliance-playing.png'});
});
test('settings have six visible groups, focused display pages and a fixed Save row that persists a checkbox',async({page})=>{
 await page.goto(url);await openSettings(page);const nav=page.getByRole('navigation',{name:'Settings categories'});await expect(nav.getByRole('button')).toHaveCount(6);
 for(const b of await nav.getByRole('button').all()){await expect(b).toBeInViewport();expect(await b.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1)).toBe(true);}
 await nav.getByRole('button',{name:'Display & skins',exact:true}).click();await expect(page.locator('[data-section=display]')).toBeVisible();
 // 3.29.0: display tasks have separate pages, reached through the fixed section navigation.
 await expect(page.locator('[data-section=presence]')).toHaveCount(0);await expect(page.locator('[data-section=appearance]')).toHaveCount(0);const links=page.getByRole('navigation',{name:'In this section'});await expect(links.getByRole('button')).toHaveText(['Brightness','Screen rest','Now Playing','Widgets','Appearance','Presence']);
 await links.getByRole('button',{name:'Presence',exact:true}).click();await expect(page.locator('[data-section=presence]')).toHaveCount(1);await expect(page.locator('[data-section=display]')).toHaveCount(0);await expect(links.getByRole('button',{name:'Presence',exact:true})).toHaveAttribute('aria-current','location');
 await links.getByRole('button',{name:'Brightness',exact:true}).click();await expect(page.locator('[data-section=display]')).toBeVisible();
 await links.getByRole('button',{name:'Screen rest',exact:true}).click();await expect(page.locator('[data-section=standby]')).toBeVisible();
 await page.getByLabel('Show wake hint',{exact:true}).uncheck();const save=page.getByRole('button',{name:'Save',exact:true});await expect(save).toBeEnabled();await save.click();await expect(page.locator('[data-saved=true]')).toBeVisible();await expect(save).toBeVisible();await expect(save).toBeDisabled();
 expect((await(await page.request.get('/api/preferences')).json()).prefs.screen.showHint).toBe(false);await page.screenshot({path:'test-results/appliance-settings.png'});
 await openSettingsCategories(page);await nav.getByRole('button',{name:'Audio',exact:true}).click();await page.getByRole('navigation',{name:'In this section'}).getByRole('button',{name:'Room measurement',exact:true}).click();await expect(page.locator('[data-section=measurement]')).toHaveCount(1);await expect(page.locator('[data-section=video]')).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBe(800);
});
test('Wi-Fi scans when opened, selecting an SSID opens the password workflow and full QWERTY has numbers',async({page})=>{
 const scans=[],connections=[];await page.route('**/api/device',async r=>{const b=r.request().postDataJSON();if(b.command==='wifi-scan'){scans.push(b);return r.fulfill({json:{supported:true,interface:'wlan0',hotspotSupported:true,networks:[{ssid:'Studio WiFi',signal:90,security:'WPA2'}]}});}if(b.command==='wifi'){connections.push(b);return r.fulfill({json:{connected:true,simulated:true}});}return r.continue();});
 await page.goto(url);await openSettings(page,'Connections');const ssid=page.getByRole('button',{name:/Studio WiFi/});await expect(ssid).toBeVisible();expect(scans).toHaveLength(1);await ssid.click();const keyboard=page.getByRole('dialog',{name:'Touch keyboard',exact:true});await expect(keyboard).toBeVisible();
 for(const key of ['1','2','9','q','w','e'])await expect(keyboard.getByRole('button',{name:'Key '+key,exact:true})).toBeVisible();expect(await keyboard.boundingBox()).toMatchObject({x:0,y:0,width:1280,height:800});
 await keyboard.getByLabel('Keyboard entry',{exact:true}).fill('examplepass');await keyboard.getByRole('button',{name:'Done typing',exact:true}).click();const join=page.getByRole('dialog',{name:'Join Wi-Fi network',exact:true});await expect(join).toBeVisible();await join.getByRole('button',{name:'Join network',exact:true}).click();await expect.poll(()=>connections.length).toBe(1);expect(connections[0].args).toEqual({interface:'wlan0',ssid:'Studio WiFi',password:'examplepass',confirmed:true});
});
test('search opens a full keyboard and New search starts fresh without tapping old text',async({page})=>{
 await page.goto(url);await page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name:'Search',exact:true}).click();const kb=page.getByRole('dialog',{name:'Touch keyboard',exact:true});await expect(kb).toBeVisible();await kb.getByLabel('Keyboard entry',{exact:true}).fill('Tycho 2024');await kb.getByRole('button',{name:'Done typing',exact:true}).click();await expect(page.getByLabel('Search music',{exact:true})).toHaveValue('Tycho 2024');await page.getByRole('button',{name:'New search',exact:true}).click();await expect(kb).toBeVisible();await expect(kb.getByLabel('Keyboard entry',{exact:true})).toHaveValue('');
});
test('the DSI boundary owns selection, context menus, external links and native JS dialogs',async({page})=>{
 const native=[];page.on('dialog',d=>{native.push(d.type());d.dismiss();});const popups=[];page.on('popup',p=>popups.push(p));await page.goto(url);await expect(page.locator('html')).toHaveAttribute('translate','no');
 await expect(page.locator('.m2-playing h2')).toBeVisible();
 const result=await page.evaluate(()=>{const target=document.querySelector('.m2-playing h2');const context=target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));const select=target.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true}));window.alert('Own dialog');return {context,select,cursor:getComputedStyle(target).cursor,selection:getComputedStyle(target).userSelect};});expect(result).toMatchObject({context:false,select:false,cursor:'none',selection:'none'});expect(native).toEqual([]);await page.getByRole('dialog',{name:'TuneBox message',exact:true}).getByRole('button',{name:'Close',exact:true}).click();
 await page.evaluate(()=>{const a=document.createElement('a');a.href='https://example.com/guide';a.target='_blank';document.body.append(a);a.click();});await expect(page.getByRole('dialog',{name:'Open on another device',exact:true})).toBeVisible();expect(popups).toEqual([]);
});
test('colour and PIN entry use owned controls rather than browser pickers or password fields',async({page})=>{
 await page.goto(url);await openSettings(page,'Display & skins');await page.getByRole('navigation',{name:'In this section'}).getByRole('button',{name:'Screen rest',exact:true}).click();await page.getByRole('button',{name:'Left meter color',exact:true}).click();const colour=page.getByRole('dialog',{name:'Left meter color',exact:true});await expect(colour).toBeVisible();await colour.getByRole('button',{name:'#68b3a0',exact:true}).click();await colour.getByRole('button',{name:'Apply color',exact:true}).click();await page.getByRole('button',{name:'Cancel',exact:true}).click();await openSettingsCategories(page);await page.getByRole('navigation',{name:'Settings categories'}).getByRole('button',{name:'Device',exact:true}).click();await page.getByRole('navigation',{name:'In this section'}).getByRole('button',{name:'Security',exact:true}).click();await page.getByLabel('New PIN',{exact:true}).click();await expect(page.getByRole('dialog',{name:'Touch keyboard',exact:true})).toBeVisible();await expect(page.locator('input[type=password]')).toHaveCount(0);
});
test('paused PCM stays as silent meters and a full-width spectrum instead of an export warning',async({page})=>{
 await page.route('**/api/audio?*',r=>r.fulfill({json:{configured:true,enabled:true,status:'idle',measurement:null,matchesSelected:true}}));await page.goto(url);await page.getByRole('button',{name:'Switch visualizer',exact:true}).click();await expect(page.locator('.audio-light-bars span')).toHaveCount(12);await page.getByRole('button',{name:'Switch visualizer',exact:true}).click();const plot=page.getByRole('region',{name:'Real audio measurement',exact:true});await expect(plot).toBeVisible();await expect(plot.locator('.audio-band')).toHaveCount(32);await expect(plot).not.toContainText('PCM-export');await expect(plot).not.toContainText('export');expect((await plot.boundingBox()).width).toBeGreaterThanOrEqual(390);expect((await plot.boundingBox()).height).toBeGreaterThanOrEqual(250);await page.screenshot({path:'test-results/appliance-spectrum.png'});
});
test('update checks show movement, software version, relative age and a green completion mark',async({page})=>{
 const existing=await(await page.request.get('/api/updates')).json();let checked=false;await page.route('**/api/updates',r=>r.fulfill({json:{...existing,status:checked?'up-to-date':'available',checkedAt:checked?new Date().toISOString():new Date(Date.now()-180000).toISOString(),available:checked?null:{release:'test-new'},current:{release:'current-test'},manager:{...existing.manager,managed:true,configured:true}}}));await page.route('**/api/device',async r=>{const b=r.request().postDataJSON();if(b.command==='check'){await new Promise(resolve=>setTimeout(resolve,700));checked=true;return r.fulfill({json:{queued:true}});}return r.continue();});
 await page.goto(url);await openSettings(page,'Updates');const update=page.locator('[data-section=updates]');await expect(update).toContainText('Software version');await expect(update).toContainText('3 minutes ago');await update.getByRole('button',{name:'Check for updates',exact:true}).click();await expect(update.getByText('Checking for updates…',{exact:true})).toBeVisible();await expect(update.locator('[data-current=true]')).toBeVisible();await expect(update.locator('[data-current=true] svg')).toHaveAttribute('data-icon','check');await expect(update).toContainText('Just now');
});

test('a notification opens the matching settings section with its category highlighted',async({page})=>{
 const existing=await(await page.request.get('/api/updates')).json();
 await page.route('**/api/updates',r=>r.fulfill({json:{...existing,status:'available',available:{release:'new-test'},manager:{...existing.manager,configured:true}}}));
 await page.goto(url);await page.getByRole('button',{name:'Notifications',exact:true}).click();
 const tray=page.getByRole('dialog',{name:'Notification panel',exact:true});await expect(tray.getByRole('heading',{name:'Update available',exact:true})).toBeVisible();
 await tray.getByRole('button',{name:'Open Updates',exact:true}).click();await expect(tray).not.toBeVisible();
 await expect(page.locator('[data-section=updates]')).toHaveAttribute('data-current','true');await expect(page.locator('[data-section=updates]')).toBeInViewport();
 await openSettingsCategories(page);await expect(page.getByRole('navigation',{name:'Settings categories'}).getByRole('button',{name:'Updates',exact:true})).toHaveAttribute('aria-current','page');
});
test('the update notice follows its condition: offer, then "Update installed" until dismissed',async({page})=>{
 const existing=await(await page.request.get('/api/updates')).json();
 let info={...existing,status:'available',current:{release:'old-test',label:'GUI 3.9.2 · HOTFIX'},available:{release:'new-test',label:'GUI 3.10.0 · POLISH'},manager:{...existing.manager,configured:true,simulated:true}};
 await page.route('**/api/updates',r=>r.fulfill({json:info}));
 await page.goto(url);const bell=page.getByRole('button',{name:'Notifications',exact:true});await bell.click();
 const tray=page.getByRole('dialog',{name:'Notification panel',exact:true});
 await tray.getByRole('button',{name:'Update available',exact:true}).click();await expect(tray.getByRole('heading',{name:'Update available',exact:true})).toBeVisible();
 await tray.getByRole('button',{name:'Close notifications',exact:true}).click();
 // The device restarts on the new release and already reports up to date.
 info={...info,status:'up-to-date',current:{release:'new-test',label:'GUI 3.10.0 · POLISH'},available:null};
 await page.waitForTimeout(3500);await bell.click();
 await tray.getByRole('button',{name:'Update installed',exact:true}).click();await expect(tray.getByRole('heading',{name:'Update installed',exact:true})).toBeVisible();await expect(tray).toContainText('GUI 3.10.0 · POLISH');
 await expect(tray.getByRole('button',{name:'Update available',exact:true})).toHaveCount(0);
 await tray.getByRole('button',{name:'Dismiss',exact:true}).click();await expect(tray.getByRole('button',{name:'Update installed',exact:true})).toHaveCount(0);
 await page.reload();await bell.click();await expect(tray.getByRole('button',{name:'Update installed',exact:true})).toHaveCount(0);
});
test('a tap on the progress bar seeks once to that spot and the bar does not snap back',async({page})=>{
 const seeks=[];await page.route('**/api/event',async r=>{const e=r.request().postDataJSON();if(e.type==='seek')seeks.push(e);return r.continue();});
 await page.goto(url);const seek=page.locator('.seek-control input');await expect(seek).toBeEnabled();
 const box=await seek.boundingBox(),max=Number(await seek.getAttribute('max'));
 await page.touchscreen.tap(box.x+10+(box.width-20)*.5,box.y+box.height/2);
 await expect.poll(()=>seeks.length).toBe(1);expect(Math.abs(seeks[0].position-max/2)).toBeLessThanOrEqual(max*.03);
 await page.waitForTimeout(600);expect(seeks).toHaveLength(1);
 expect(Math.abs(Number(await seek.inputValue())-max/2)).toBeLessThanOrEqual(max*.03+2);
 // Drag shows the preview time in the clock while the finger moves, and only the release seeks.
 await page.mouse.move(box.x+box.width*.2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width*.3,box.y+box.height/2,{steps:3});
 await expect(page.locator('.seek-control')).toHaveAttribute('data-dragging','true');expect(seeks).toHaveLength(1);
 await page.mouse.up();await expect.poll(()=>seeks.length).toBe(2);await expect(page.locator('.seek-control')).not.toHaveAttribute('data-dragging','true');
});
test('seeking previews during drag, sends one final request and can be disabled in Playback',async({page})=>{
 const seeks=[];await page.route('**/api/event',async r=>{const e=r.request().postDataJSON();if(e.type==='seek')seeks.push(e);return r.continue();});
 await page.goto(url);const seek=page.locator('.seek-control input');await expect(seek).toBeEnabled();
 const box=await seek.boundingBox(),y=box.y+box.height/2;await page.mouse.move(box.x+box.width*.25,y);await page.mouse.down();await page.mouse.move(box.x+box.width*.65,y,{steps:5});expect(seeks).toHaveLength(0);await page.mouse.up();await expect.poll(()=>seeks.length).toBe(1);expect(seeks[0].position).toBeGreaterThan(200);
 await openSettings(page,'Playback');await page.getByLabel('Allow seeking',{exact:true}).uncheck();await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('[data-saved=true]')).toBeVisible();await page.getByRole('button',{name:'Open Now Playing',exact:true}).click();await expect(seek).toBeDisabled();
});
