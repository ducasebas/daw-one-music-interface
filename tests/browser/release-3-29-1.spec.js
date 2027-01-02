import {test,expect} from '@playwright/test';
// 3.29.1 (owner, 13 December 2026): the note said "join this room to play along" but had no button, so TuneBox
// controlled the playing Rivo and stayed silent. A compatible room now gets "Play along", confirmed once.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800}});
const room=(id,state,extra={})=>({id,name:id==='pi'?'TuneBox':'Rivo',provider:'squeezelite',type:'player',available:true,state,volume:id==='pi'?20:100,muted:false,canVolume:true,canMute:true,canGroup:true,canGroupWith:['pi','rivo'],parentId:null,members:[],staticMembers:[],title:state==='playing'?'Near Light':'',artist:'Ólafur Arnalds',isLocal:id==='pi',...extra});
async function fixture(page,{reason='not-joined',local={}}={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken;
 await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});await page.request.post('/api/scenario',{data:{name:'Playback'}});
 const s=await(await page.request.get('/api/state')).json();s.mode='music-assistant';s.musicAssistant={...s.musicAssistant,mode:'music-assistant',connected:true,controlEnabled:true,status:'connected',playerId:'rivo'};s.playback.connected=true;s.onboardingRequired=false;s.listening={name:'Rivo',reason};
 const data={configured:true,connected:true,controlEnabled:true,locked:false,localId:'pi',selectedId:'rivo',bootId:'boot-one',revision:'b'.repeat(64),limit:60,localLimit:25,rooms:[room('pi','idle',local),room('rivo','playing')],busy:false};
 const f={data,calls:[]};
 await page.addInitScript(()=>{try{localStorage.setItem('tunebox-startup-room-choice',JSON.stringify({bootId:'boot-one'}));}catch{}});
 await page.route('**/api/events',r=>r.abort());await page.route('**/api/state',r=>r.fulfill({json:s}));
 await page.route('**/api/rooms',async r=>{
  if(r.request().method()==='GET')return r.fulfill({json:data});
  f.calls.push(r.request().postDataJSON());data.rooms[0].parentId='rivo';data.rooms[0].state='playing';data.rooms[1].members=['pi'];
  s.listening=null;const next={...s};return r.fulfill({json:{rooms:data,snapshot:next}});
 });
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});return f;
}
const note=page=>page.locator('.listening-note').first();
const dialog=page=>page.getByRole('dialog',{name:'Play along',exact:true});
// 3.30.12 (owner): the Play along question opens by itself once per room; the note's button opens it again.
const openPlayAlong=async page=>{await expect(dialog(page)).toBeVisible({timeout:10000});};
test('the not-playing-along note offers Play along and joins the playing room after one confirmation',async({page})=>{
 const f=await fixture(page);
 await expect(note(page)).toContainText('TuneBox is not playing along.');await expect(note(page)).toContainText('Tap Play along');await page.screenshot({path:'test-results/play-along-note.png'});
 await openPlayAlong(page);await dialog(page).getByRole('button',{name:'Cancel',exact:true}).click();await expect(dialog(page)).toHaveCount(0);
 await page.waitForTimeout(1500);await expect(dialog(page)).toHaveCount(0);
 await note(page).getByRole('button',{name:'Play along',exact:true}).click();
 await expect(dialog(page)).toBeVisible();await expect(dialog(page)).toContainText('Listen to Rivo here too?');await page.screenshot({path:'test-results/play-along-dialog.png'});expect(f.calls).toHaveLength(0);
 await dialog(page).getByRole('button',{name:'Join Rivo',exact:true}).click();
 await expect(dialog(page)).toHaveCount(0);
 expect(f.calls).toEqual([{action:'join',playerId:'pi',targetId:'rivo',revision:'b'.repeat(64),confirmed:true}]);
 await expect(page.locator('.listening-note')).toHaveCount(0);
});
test('a loud TuneBox must be lowered first, and an incompatible room keeps only the Rooms pointer',async({page})=>{
 await fixture(page,{local:{volume:40}});
 await openPlayAlong(page);
 await expect(dialog(page)).toContainText('Check or lower TuneBox volume');await expect(dialog(page).getByRole('button',{name:'Join Rivo',exact:true})).toBeDisabled();
 await dialog(page).getByRole('button',{name:'Cancel',exact:true}).click();await expect(dialog(page)).toHaveCount(0);
 await page.unrouteAll({behavior:'ignoreErrors'});
 await fixture(page,{reason:'incompatible'});
 await expect(note(page)).toContainText('cannot group');await expect(note(page).getByRole('button',{name:'Play along'})).toHaveCount(0);await expect(note(page).getByRole('button',{name:'Rooms',exact:true})).toBeVisible();
});
// 3.29.1 (owner): settings open without the player bar so the page needs less scrolling; the same pull brings it back.
test('settings hide the player bar, give its room to the page and bring it back with the pull',async({page})=>{
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Settings'}).first().click();
 const shell=page.locator('main.music2');await expect(shell).toHaveAttribute('data-footer','hidden');
 await page.getByText('Audio & DSP',{exact:true}).first().click();
 await expect.poll(async()=>(await page.locator('.hub-savebar').boundingBox())?.y??0).toBeGreaterThan(640);
 await page.waitForTimeout(1500);await page.screenshot({path:'test-results/settings-no-footer.png'});
 await page.getByRole('button',{name:'Show player controls'}).click();
 await expect(shell).toHaveAttribute('data-footer','shown');await expect(page.locator('.m2-player')).toBeInViewport();
 await expect.poll(async()=>(await page.locator('.hub-savebar').boundingBox())?.y??999).toBeLessThan(622);
 await page.waitForTimeout(800);await page.screenshot({path:'test-results/settings-footer-back.png'});await page.getByRole('button',{name:'Hide player controls'}).click();await page.screenshot({path:'test-results/settings-footer-hid.png'});await expect(shell).toHaveAttribute('data-footer','hidden');
 await page.getByRole('button',{name:'Open Now Playing',exact:true}).click();await expect(shell).toHaveAttribute('data-page','playing');await expect(shell).toHaveAttribute('data-footer','shown');await expect(page.locator('.m2-player')).toBeInViewport();
});
