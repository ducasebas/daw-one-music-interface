import {test,expect} from '@playwright/test';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function prefs(page,patch={}){const t=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':t};await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',...patch}}}});await page.request.post('/api/scenario',{data:{name:'Playback'}});}
const value=page=>page.locator('.m2-player .touch-volume-slider').getAttribute('aria-valuenow').then(Number);

// Owner, 2 December 2026: "volume mag je niet voorbij een bepaalde waarde slepen, dan alleen stapsgewijs".
test('the volume drags freely up to 60 % and above that only goes up one step at a time',async({page})=>{
 await prefs(page);await page.goto(url);
 const slider=page.locator('.m2-player .touch-volume-slider');await expect(slider).toBeVisible();
 await expect(page.locator('.m2-player .touch-volume')).toHaveAttribute('style',/--touch-volume-cap: ?60%/);
 const box=await slider.boundingBox(),y=box.y+box.height/2,start=await value(page),x=box.x+12+(box.width-24)*start/100;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+40,y);await page.mouse.move(box.x+box.width-2,y,{steps:8});
 await expect(page.locator('.touch-volume-note')).toContainText('Above 60% only step by step with +');
 await page.mouse.up();
 await expect.poll(()=>value(page)).toBe(60);
 await page.waitForTimeout(300);await page.screenshot({path:test.info().outputPath('volume-cap.png')});
 await page.getByRole('button',{name:'Volume up',exact:true}).click();
 await expect.poll(()=>value(page)).toBe(65);
 await expect(page.locator('.m2-player .touch-volume')).toHaveAttribute('data-above-cap','true');
 // A drag that starts above the safe level cannot go further up.
 const b2=await slider.boundingBox(),x2=b2.x+12+(b2.width-24)*0.65;
 await page.mouse.move(x2,y);await page.mouse.down();await page.mouse.move(x2+20,y);await page.mouse.move(b2.x+b2.width-2,y,{steps:6});await page.mouse.up();
 await expect.poll(()=>value(page)).toBe(65);
});
test('the safe level is a setting under Playback, and No limit turns it off',async({page})=>{
 await prefs(page,{volumeDragLimit:100});await page.goto(url);
 await expect(page.locator('.m2-player .touch-volume')).not.toHaveAttribute('style',/--touch-volume-cap/);
 await page.locator('.m2-header').getByRole('button',{name:'Settings',exact:true}).click();
 await page.locator('.settings-categories').getByRole('button',{name:'Playback',exact:true}).click();
 const select=page.getByRole('combobox',{name:'Slide volume freely up to',exact:true});await expect(select).toHaveValue('100');
 await select.selectOption('50');await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect.poll(async()=>(await(await page.request.get('/api/preferences')).json()).prefs.volumeDragLimit).toBe(50);
});
test('outside Now Playing the footer has large − and + buttons instead of a tiny slider',async({page})=>{
 await prefs(page);await page.goto(url);
 await page.locator('.m2-header').getByRole('button',{name:'Settings',exact:true}).click();
 const footer=page.locator('.m2-player');await expect(footer.locator('.touch-volume[data-compact]')).toBeVisible();
 await expect(footer.locator('.touch-volume-slider')).toHaveCount(0);
 for(const name of ['Volume down','Volume up']){const b=await footer.getByRole('button',{name,exact:true}).boundingBox();expect(b.width).toBeGreaterThanOrEqual(80);expect(b.height).toBeGreaterThanOrEqual(64);}
 const before=Number((await footer.locator('.touch-volume-readout strong').innerText()).replace(/\D/g,''));
 await footer.getByRole('button',{name:'Volume up',exact:true}).click();
 await expect.poll(async()=>Number((await footer.locator('.touch-volume-readout strong').innerText()).replace(/\D/g,''))).toBe(before+2);
 await page.screenshot({path:test.info().outputPath('compact-footer.png')});
});
test('Bluetooth Now Playing: instructions behind a question mark, and play, pause and skip go to the device',async({page})=>{
 await prefs(page);
 const state=await(await page.request.get('/api/state')).json(),posts=[];
 const bluetooth={supported:true,active:true,sessionId:'0f0e0d0c-0b0a-4908-8706-050403020100',phase:'active',volume:20,limit:40,available:true,discoverable:false,devices:[{address:'AA:BB:CC:DD:EE:FF',name:'iPad',connected:true,paired:true,title:'Holocene',artist:'Bon Iver',status:'paused',controls:true,link:null,transport:null}],pairing:null};
 await page.route('**/api/events',r=>r.abort());
 await page.route('**/api/state',r=>r.fulfill({json:{...state,bluetooth}}));
 await page.route('**/api/device',async r=>{const body=r.request().postDataJSON();posts.push(body);if(body.command==='bluetooth-media')return r.fulfill({json:{sent:body.args.action}});return r.continue();});
 await page.goto(url);
 const playing=page.locator('.bluetooth-playing');await expect(playing).toContainText('Holocene');
 await expect(playing).not.toContainText('amplifier');
 await playing.getByRole('button',{name:'How Bluetooth works',exact:true}).click();
 const help=page.getByRole('dialog',{name:'How Bluetooth works',exact:true});await expect(help).toContainText('Set the volume on TuneBox');
 await page.screenshot({path:test.info().outputPath('bluetooth-help.png')});
 await help.getByRole('button',{name:'Close',exact:true}).click();await expect(help).toHaveCount(0);
 const play=page.locator('.m2-transport .m2-play');await expect(play).toBeEnabled();await play.click();
 await page.locator('.m2-transport').getByRole('button',{name:'Next track',exact:true}).click();
 await expect.poll(()=>posts.filter(p=>p.command==='bluetooth-media').map(p=>p.args.action)).toEqual(['play','next']);
});
test('a tap on the lit track radio switch stops track radio and keeps the song',async({page})=>{
 await prefs(page);
 const state=await(await page.request.get('/api/state')).json(),song=(id,title)=>({id,title,artist:'Bon Iver',album:'For Emma',duration:271,mediaKey:'a'.repeat(64)});
 const box={queue:[song('q1','Skinny Love'),song('r2','Holocene')],radio:true},stops=[];
 const snap=()=>({...state,mode:'music-assistant',musicAssistant:{...(state.musicAssistant||{}),connected:true,controlEnabled:true},playback:{...state.playback,connected:true,playing:true,queue:box.queue,index:0,queueId:'pi',radio:box.radio,capabilities:['volume_set']}});
 await page.route('**/api/events',r=>r.abort());
 await page.route('**/api/state',r=>r.fulfill({json:snap()}));
 await page.route('**/api/library/radio/stop',async r=>{stops.push(r.request().postDataJSON());box.radio=false;box.queue=[box.queue[0]];await r.fulfill({json:snap()});});
 await page.goto(url);
 const radio=page.locator('.m2-player>.m2-radio');await expect(radio).toHaveAttribute('aria-pressed','true');await expect(radio).toHaveAttribute('aria-label','Stop track radio');
 await radio.click();
 await expect(radio).toHaveAttribute('aria-pressed','false');expect(stops).toEqual([{mediaKey:'a'.repeat(64)}]);
 await expect(page.getByRole('dialog',{name:'Track radio',exact:true})).toHaveCount(0);
 await expect(page.locator('.m2-track')).toContainText('Skinny Love');
});
test('the Bluetooth wizard talks about devices and offers Close once a device is connected',async({page})=>{
 await prefs(page);
 const state=await(await page.request.get('/api/state')).json();
 const bluetooth={supported:true,active:true,sessionId:'0f0e0d0c-0b0a-4908-8706-050403020100',phase:'active',volume:0,limit:40,available:true,discoverable:false,devices:[{address:'AA:BB:CC:DD:EE:FF',name:'iPad',connected:true,paired:true,title:'',artist:'',status:'playing',controls:true,link:null,transport:null}],pairing:null};
 await page.route('**/api/events',r=>r.abort());
 await page.route('**/api/state',r=>r.fulfill({json:{...state,bluetooth}}));
 await page.route('**/api/bluetooth',r=>r.fulfill({json:bluetooth}));
 await page.goto(url);
 await page.locator('.bluetooth-playing').getByRole('button',{name:'Bluetooth settings',exact:true}).click();
 await page.waitForTimeout(800);await page.screenshot({path:test.info().outputPath('bluetooth-settings.png')});
 const open=page.getByRole('button',{name:/^Bluetooth/}).filter({hasText:/Set up|Connected|Optional/});
 if(await open.count())await open.first().click();
 const wizard=page.locator('dialog.setup-journey');
 if(await wizard.count()){
  await expect(wizard.locator('header button')).toHaveText('Close');
  await expect(wizard).not.toContainText(/your phone|the phone|a phone for|this phone/i);
  await page.screenshot({path:test.info().outputPath('bluetooth-wizard.png')});
 }else{
  const receiver=page.locator('.bluetooth-receiver');await expect(receiver).toContainText('Play from your device');await expect(receiver).not.toContainText(/your phone|the phone|a phone for|this phone/i);
 }
});
