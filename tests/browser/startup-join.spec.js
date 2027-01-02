import {test,expect} from '@playwright/test';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800}});
const room=(id,state,extra={})=>({id,name:id==='pi'?'TuneBox':'Rivo',provider:'squeezelite',type:'player',available:true,state,volume:id==='pi'?20:100,muted:false,canVolume:true,canMute:true,canGroup:true,canGroupWith:['pi','rivo'],parentId:null,members:[],staticMembers:[],title:state==='playing'?'Near Light':'',artist:'Ólafur Arnalds',isLocal:id==='pi',...extra});
async function fixture(page,{local={},locked=false,deferred=false,updating=false,offer=null}={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken;
 await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});await page.request.post('/api/scenario',{data:{name:'Playback'}});await page.request.post('/api/event',{data:{type:'pause'}});
 const s=await(await page.request.get('/api/state')).json();s.mode='music-assistant';s.musicAssistant={...s.musicAssistant,mode:'music-assistant',connected:true,controlEnabled:true,status:'connected',playerId:'pi'};s.playback.connected=true;s.onboardingRequired=false;
 if(deferred){s.onboardingRequired=true;s.preferences.setupDeferred=true;}
 if(offer)s.rejoinOffer=offer;
 const data={configured:true,connected:true,controlEnabled:true,locked,localId:'pi',selectedId:'pi',bootId:'boot-one',revision:'a'.repeat(64),limit:60,localLimit:25,rooms:[room('pi','idle',local),room('rivo','playing')],busy:false};if(offer)data.rejoin={id:offer,targetId:'rivo',name:'Rivo'};const f={data,calls:[],reads:0,delay:0,earlyState:false};
 await page.route('**/api/events',r=>r.abort());await page.route('**/api/state',r=>r.fulfill({json:s}));
 if(locked)await page.route('**/api/security/status',r=>r.fulfill({json:{enabled:true,unlocked:false,remainingSeconds:0}}));
 if(updating){const info=await(await page.request.get('/api/updates')).json();await page.route('**/api/updates',r=>r.fulfill({json:{...info,status:'installing',manager:{...info.manager,simulated:true}}}));}
 await page.route('**/api/rooms',async r=>{
  if(r.request().method()==='GET'){f.reads++;return r.fulfill({json:data});}
  const body=r.request().postDataJSON();f.calls.push(body);if(f.earlyState){data.rooms[0].parentId='rivo';data.rooms[0].state='playing';}if(f.delay)await new Promise(resolve=>setTimeout(resolve,f.delay));
  data.rooms[0].parentId='rivo';data.rooms[0].state='playing';data.rooms[1].members=['pi'];return r.fulfill({json:{rooms:data}});
 });
 await page.goto(url);return f;
}
const prompt=page=>page.getByRole('dialog',{name:'Join existing music',exact:true});
// 3.28.13 (owner): the question waits in the notification tray; "Listen together…" there opens the full choice.
async function show(page){
 await expect(async()=>{await page.evaluate(()=>{document.querySelector('dialog.wall-notifications[open]')?.close();dispatchEvent(new Event('tunebox:open-notifications'));});await page.locator('dialog.wall-notifications[open]').getByRole('button',{name:'Listen together…',exact:true}).click({timeout:1000});}).toPass({timeout:15000});
 await expect(prompt(page)).toBeVisible();
}
test('startup asks after the splash and joins the playing Rivo only after an explicit tap',async({page})=>{
 const f=await fixture(page);f.delay=4500;f.earlyState=true;
 if(await page.locator('.startup-screen').isVisible())await expect(prompt(page)).toHaveCount(0);
 await show(page);await expect(prompt(page)).toContainText('may briefly interrupt');expect(f.calls).toHaveLength(0);const b=await prompt(page).boundingBox();expect(b.y).toBeGreaterThanOrEqual(0);expect(b.y+b.height).toBeLessThanOrEqual(800);await page.screenshot({path:'test-results/startup-join.png',animations:'disabled'});
 await prompt(page).getByRole('button',{name:'Join Rivo',exact:true}).click();await expect(prompt(page)).toContainText('Synchronizing…');await expect(prompt(page).getByRole('button',{name:'Keep separate',exact:true})).toBeDisabled();
 await page.waitForTimeout(3200);await expect(prompt(page)).toBeVisible();
 await expect(prompt(page)).toHaveCount(0);expect(f.calls).toEqual([{action:'join',playerId:'pi',targetId:'rivo',revision:'a'.repeat(64),confirmed:true}]);
});
test('keep separate sends no player command and persists for this boot across page reloads',async({page})=>{
 const f=await fixture(page);await show(page);await prompt(page).getByRole('button',{name:'Keep separate',exact:true}).click();await expect(prompt(page)).toHaveCount(0);
 const reads=f.reads;await page.reload();await page.locator('.startup-screen').waitFor({state:'hidden'});await expect.poll(()=>f.reads).toBeGreaterThan(reads);await expect(prompt(page)).toHaveCount(0);expect(f.calls).toHaveLength(0);
 f.data.bootId='boot-two';await page.reload();await show(page);expect(f.calls).toHaveLength(0);
});
test('a source that stops playing cannot be joined from an old startup prompt',async({page})=>{
 const f=await fixture(page);await show(page);f.data.rooms[1].state='paused';await expect(prompt(page).getByRole('button',{name:'Join Rivo',exact:true})).toHaveCount(0);expect(f.calls).toHaveLength(0);
});
test('an already grouped or playing TuneBox does not receive a redundant join question',async({page})=>{
 const f=await fixture(page,{local:{parentId:'rivo'}});await page.locator('.startup-screen').waitFor({state:'hidden'});await expect.poll(()=>f.reads).toBeGreaterThan(0);await expect(prompt(page)).toHaveCount(0);expect(f.calls).toHaveLength(0);
 f.data.bootId='playing-boot';f.data.rooms[0].parentId=null;f.data.rooms[0].state='playing';const reads=f.reads;await page.reload();await page.locator('.startup-screen').waitFor({state:'hidden'});await expect.poll(()=>f.reads).toBeGreaterThan(reads);await expect(prompt(page)).toHaveCount(0);
});
test('startup keeps a high local volume blocked while retaining the playing room volume',async({page})=>{
 const f=await fixture(page,{local:{volume:70}});await show(page);await expect(prompt(page).getByRole('button',{name:'Join Rivo',exact:true})).toBeDisabled();await expect(prompt(page)).toContainText('Check or lower TuneBox volume');expect(f.data.rooms[1].volume).toBe(100);expect(f.calls).toHaveLength(0);
});
test('a protected startup group change offers the normal PIN unlock without sending a join',async({page})=>{
 const f=await fixture(page,{locked:true});await show(page);await expect(prompt(page).getByRole('button',{name:'Join Rivo',exact:true})).toBeDisabled();await prompt(page).getByRole('button',{name:'Unlock settings to join',exact:true}).click();await expect(page.getByRole('heading',{name:'Unlock settings',exact:true})).toBeVisible();expect(f.calls).toHaveLength(0);
});
test('finishing setup later still permits an explicit startup join after reaching the music screen',async({page})=>{
 const f=await fixture(page,{deferred:true});await show(page);expect(f.calls).toHaveLength(0);await expect(prompt(page).getByRole('button',{name:'Join Rivo',exact:true})).toBeEnabled();
});
test('the startup question cannot cover an active software installation',async({page})=>{
 const f=await fixture(page,{updating:true});await page.locator('.startup-screen').waitFor({state:'hidden'});await expect(page.locator('.update-sheet')).toBeVisible();await expect(prompt(page)).toHaveCount(0);expect(f.calls).toHaveLength(0);
});

test('3.28.10: after a room measurement left Rivo, TuneBox offers the way back once, with its local volume',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('tunebox-startup-room-choice',JSON.stringify({bootId:'boot-one'})));
 const offer='11111111-2222-4333-8444-555555555555',f=await fixture(page,{offer,local:{volume:12}});
 await show(page);await expect(prompt(page)).toContainText('Back to Rivo?');await expect(prompt(page)).toContainText('MEASUREMENT FINISHED');
 await expect(prompt(page)).toContainText('TuneBox volume: 12%');
 await prompt(page).getByRole('button',{name:'Join Rivo',exact:true}).click();
 await expect(prompt(page)).toHaveCount(0,{timeout:10000});expect(f.calls).toEqual([{action:'join',playerId:'pi',targetId:'rivo',revision:'a'.repeat(64),confirmed:true}]);
});
test('3.28.10: the local volume above the limit on the natural scale keeps Listen together disabled',async({page})=>{
 await fixture(page,{local:{volume:30}});
 await show(page);await expect(prompt(page).getByRole('button',{name:'Join Rivo',exact:true})).toBeDisabled();
});
// 3.30.12 (owner, 2 January 2027: "… als pop-up"): the join question opens once by itself; after closing it waits in the tray.
test('3.30.12: the join question pops up once; after closing it waits in the tray and the bell asks for attention',async({page})=>{
 const f=await fixture(page);await page.locator('.startup-screen').waitFor({state:'hidden'}).catch(()=>{});
 await expect.poll(()=>f.reads,{timeout:10000}).toBeGreaterThan(0);
 await expect(prompt(page)).toBeVisible({timeout:10000});await page.keyboard.press('Escape');
 await page.waitForTimeout(3000);await expect(prompt(page)).toHaveCount(0);await expect(page.locator('.wall-bell i')).toHaveCount(1);
 await page.locator('.wall-bell').click();const tray=page.locator('dialog.wall-notifications[open]');
 await expect(tray).toContainText('Music is already playing');await expect(tray).toContainText('Playing in Rivo. Listen here too?');
 await tray.getByRole('button',{name:'Keep separate',exact:true}).click();await expect(tray).toHaveCount(0);
 await page.locator('.wall-bell').click();await expect(page.locator('dialog.wall-notifications[open]')).not.toContainText('Music is already playing');expect(f.calls).toHaveLength(0);
});
