import {test,expect} from '@playwright/test';
import {openVolume} from './volume-helpers.js';
import {chooseSettingsSection} from './settings-helpers.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function prefs(page,patch={}){const t=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':t};await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',...patch}}}});await page.request.post('/api/scenario',{data:{name:'Playback'}});}
// 3.28.5: the slider lives in the volume pop-up.
const value=page=>page.locator('.touch-volume-popup .touch-volume-slider').getAttribute('aria-valuenow').then(Number);

// Owner, 2 December 2026: "volume mag je niet voorbij een bepaalde waarde slepen, dan alleen stapsgewijs".
test('the volume drags freely up to 60 % and above that only goes up one step at a time',async({page})=>{
 // 3.28.3: the default is 50 %; this test keeps a saved 60 %, as on the owner\'s TuneBox.
 await prefs(page,{volumeDragLimit:60,volumePopupMs:6000});await page.goto(url);
 const slider=(await openVolume(page)).locator('.touch-volume-slider');await expect(slider).toBeVisible();
 await expect(page.locator('.m2-player .touch-volume')).toHaveAttribute('style',/--touch-volume-cap: ?60%/);
 const box=await slider.boundingBox(),y=box.y+box.height/2,start=await value(page),x=box.x+12+(box.width-24)*start/100;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+40,y);await page.mouse.move(box.x+box.width-2,y,{steps:8});
 await expect(page.locator('.touch-volume-popup-note')).toContainText('Above 60% only step by step with +');
 await page.mouse.up();
 await expect.poll(()=>value(page)).toBe(60);
 await page.waitForTimeout(300);await page.screenshot({path:test.info().outputPath('volume-cap.png')});
 await page.getByRole('button',{name:'Volume up',exact:true}).click();
 await expect.poll(()=>value(page)).toBe(61);
 await expect(page.locator('.m2-player .touch-volume')).toHaveAttribute('data-above-cap','true');
 // A drag that starts above the safe level cannot go further up.
 const b2=await slider.boundingBox(),x2=b2.x+12+(b2.width-24)*0.61;
 await page.mouse.move(x2,y);await page.mouse.down();await page.mouse.move(x2+20,y);await page.mouse.move(b2.x+b2.width-2,y,{steps:6});await page.mouse.up();
 await expect.poll(()=>value(page)).toBe(61);
});
test('the safe level is on Playback’s Volume page, and No limit turns it off',async({page})=>{
 await prefs(page,{volumeDragLimit:100});await page.goto(url);
 await expect(page.locator('.m2-player .touch-volume')).not.toHaveAttribute('style',/--touch-volume-cap/);
 await chooseSettingsSection(page,'Volume',{open:true});
 const select=page.getByRole('combobox',{name:'Slide volume freely up to',exact:true});await expect(select).toHaveValue('100');
 await select.selectOption('50');await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect.poll(async()=>(await(await page.request.get('/api/preferences')).json()).prefs.volumeDragLimit).toBe(50);
});
test('outside Now Playing the footer has large − and + buttons instead of a tiny slider',async({page})=>{
 await prefs(page);await page.goto(url);
 // 3.29.1: Settings opens without the player bar; Rooms is another page outside Now Playing.
 await page.locator('.m2-header nav').getByRole('button',{name:'Rooms',exact:true}).click();
 const footer=page.locator('.m2-player');await expect(footer.locator('.touch-volume[data-compact]')).toBeVisible();
 await expect(footer.getByRole('slider',{name:'Volume',exact:true})).toHaveCount(0);
 for(const name of ['Volume down','Volume up']){const b=await footer.getByRole('button',{name,exact:true}).boundingBox();expect(b.width).toBeGreaterThanOrEqual(80);expect(b.height).toBeGreaterThanOrEqual(64);}
 const level=async()=>(await(await page.request.get('/api/state')).json()).audio.volume,before=await level();
 await footer.getByRole('button',{name:'Volume up',exact:true}).click();
 await expect.poll(level).toBe(before+1);await expect.poll(()=>value(page)).toBe(before+1);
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
 await page.route('**/api/library/artwork-for**',r=>r.fulfill({json:{artwork:null}}));
 const playing=page.locator('.bluetooth-playing');await expect(playing).toContainText('Holocene');
 // 3.26.1: where the music comes from, and only controls that work with Bluetooth.
 await expect(playing.locator('.bluetooth-source')).toHaveText('Playing from iPad');
 await expect(page.locator('.m2-player .m2-mute')).toHaveCount(0);await expect(page.locator('.m2-player .m2-keep-playing')).toHaveCount(0);await expect(page.locator('.m2-player .m2-radio')).toHaveCount(0);
 const help=await playing.locator('.bluetooth-help').boundingBox(),icon=await playing.locator('.bluetooth-help .tb-icon').boundingBox();
 expect(Math.abs((help.x+help.width/2)-(icon.x+icon.width/2))).toBeLessThanOrEqual(1.5);expect(Math.abs((help.y+help.height/2)-(icon.y+icon.height/2))).toBeLessThanOrEqual(1.5);
 await expect(playing).not.toContainText('amplifier');
 await playing.getByRole('button',{name:'How Bluetooth works',exact:true}).click();
 const helpDialog=page.getByRole('dialog',{name:'How Bluetooth works',exact:true});await expect(helpDialog).toContainText('Set the volume on TuneBox');
 await page.screenshot({path:test.info().outputPath('bluetooth-help.png')});
 await helpDialog.getByRole('button',{name:'Close',exact:true}).click();await expect(helpDialog).toHaveCount(0);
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
 await chooseSettingsSection(page,'Bluetooth');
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
test('3.26.1: Bluetooth shows the cover Music Assistant finds for the song from the device',async({page})=>{
 await prefs(page);
 const state=await(await page.request.get('/api/state')).json(),asked=[];
 const bluetooth={supported:true,active:true,sessionId:'0f0e0d0c-0b0a-4908-8706-050403020100',phase:'active',volume:20,limit:40,available:true,discoverable:false,devices:[{address:'AA:BB:CC:DD:EE:FF',name:'iPad',connected:true,paired:true,title:'Holocene',artist:'Bon Iver',status:'playing',controls:true,link:null,transport:null}],pairing:null};
 const art='/api/artwork/'+'c'.repeat(64);
 await page.route('**/api/events',r=>r.abort());
 await page.route('**/api/state',r=>r.fulfill({json:{...state,bluetooth}}));
 await page.route('**/api/library/artwork-for**',r=>{asked.push(new URL(r.request().url()).searchParams.toString());return r.fulfill({json:{artwork:art}});});
 await page.route('**/api/artwork/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#3b7"/></svg>'}));
 await page.goto(url);
 const playing=page.locator('.bluetooth-playing');await expect(playing).toHaveAttribute('data-art','true');
 await expect(playing.locator('img').first()).toHaveAttribute('src',art);
 expect(asked[0]).toBe('title=Holocene&artist=Bon+Iver');
 await page.waitForTimeout(500);await page.screenshot({path:test.info().outputPath('bluetooth-art.png')});
});
test('3.26.1/3.28.6: a tap in the top band brings the hidden menu back; the menu slides up without fading',async({page})=>{
 await prefs(page,{headerAutoHide:true});await page.goto(url);
 const shell=page.locator('.music2');await page.locator('.m2-header-pull').click();await expect(shell).toHaveAttribute('data-header','hidden');
 const brand=page.locator('.m2-header .m2-brand');await expect.poll(async()=>Number(await brand.evaluate(e=>getComputedStyle(e).opacity))).toBe(1);
 await expect.poll(async()=>(await page.locator('.m2-header').boundingBox())?.y+((await page.locator('.m2-header').boundingBox())?.height??0)).toBeLessThanOrEqual(1);
 await page.mouse.click(420,30);await expect(shell).toHaveAttribute('data-header','shown');
});
test('3.28.3: the simple tone controls show what the EQ reads back, not an old saved Bass +3',async({page})=>{
 await prefs(page,{sound:{preset:'warm',bass:3,treble:0,loudness:false}});
 // A warm EQ with Bass 0, as read back on the owner's TuneBox; the saved tone still says Bass +3.
 const freqs=[20,32,50,80,125,200,315,500,800,1250,2000,3150,5000,8000,16000],warm=hz=>hz<250?0:hz<1000?-1:hz<4000?-2:-3,sets=[];
 const controls=[{id:22,name:'Equalizer',type:'ENUMERATED',min:0,max:1,value:0,options:[{value:0,label:'On'},{value:1,label:'Off'}]},...freqs.map((hz,i)=>({id:i+2,name:String(hz).padStart(5,'0')+' Hz',type:'INTEGER',min:-15,max:15,value:warm(hz)})),{id:23,name:'Channel Left Gain',type:'INTEGER',min:-110,max:0,value:-9},{id:24,name:'Channel Right Gain',type:'INTEGER',min:-110,max:0,value:-9}];
 await page.route('**/api/device',async r=>{const body=r.request().postDataJSON();if(body.command==='dsp')return r.fulfill({json:{supported:true,card:'LouderRaspberry',controls,faults:[]}});if(body.command==='dsp-set'){sets.push(body.args.controls);return r.fulfill({json:{supported:true,card:'LouderRaspberry',controls,faults:[]}});}return r.continue();});
 await page.goto(url);await page.locator('.m2-header').getByRole('button',{name:'Settings',exact:true}).click();
 await page.locator('.settings-categories').getByRole('button',{name:'Audio',exact:true}).click();
 const bass=page.locator('.simple-sound').getByRole('slider',{name:'Bass',exact:true});await expect(bass).toBeVisible({timeout:8000});
 await expect(bass).toHaveValue('0');
 await expect(page.getByRole('button',{name:'Save',exact:true})).toBeDisabled();
 expect(sets).toEqual([]);
});
