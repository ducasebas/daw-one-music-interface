import {test,expect} from '@playwright/test';
// 3.28.13 (owner, 9 December 2026): messages go to the notification tray; tapping the album keeps the bars collapsed;
// the bars glide more slowly.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800}});
async function prefs(page,extra){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',headerHideSeconds:5,...extra}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
}
async function live(page){
 const state=await(await page.request.get('/api/state')).json();Object.assign(state,{mode:'music-assistant',onboardingRequired:false,musicAssistant:{connected:true,playerId:'pi',controlEnabled:true,volumeLimit:40}});
 state.playback={...state.playback,connected:true,playerId:'pi',playing:true,volume:20,capabilities:['volume_set','volume_mute','seek'],queue:[{id:'track',title:'Local music',artist:'Artist',album:'Album',duration:240}],index:0};
 await page.route('**/api/events',r=>r.abort());await page.route('**/api/state',r=>r.fulfill({json:state}));return state;
}
const shell=page=>page.locator('.music2');
const touch=async page=>{await shell(page).dispatchEvent('pointerdown',{isPrimary:true,pointerType:'touch',bubbles:true});await shell(page).dispatchEvent('pointerup',{isPrimary:true,pointerType:'touch',bubbles:true});};
test('flipping the album in Music Assistant keeps the menu and player bar collapsed',async({page})=>{
 await prefs(page,{footerAutoHide:5});await live(page);await page.goto(url);
 const cover=page.locator('.artwork-flippable').first();await expect(cover).toBeVisible();
 await touch(page);await expect(shell(page)).toHaveAttribute('data-footer','hidden',{timeout:12000});await expect(shell(page)).toHaveAttribute('data-header','hidden',{timeout:12000});
 await cover.click();await expect(cover).toHaveAttribute('data-flipped','true');await page.waitForTimeout(800);
 await expect(shell(page)).toHaveAttribute('data-footer','hidden');await expect(shell(page)).toHaveAttribute('data-header','hidden');
 await cover.click();await page.waitForTimeout(500);await expect(shell(page)).toHaveAttribute('data-footer','hidden');await expect(shell(page)).toHaveAttribute('data-header','hidden');
});
test('a message lands in the notification tray instead of pulling the player bar back',async({page})=>{
 await prefs(page,{footerAutoHide:5});await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
 await touch(page);await expect(shell(page)).toHaveAttribute('data-footer','hidden',{timeout:12000});
 await page.evaluate(()=>dispatchEvent(new CustomEvent('tunebox-notice',{detail:'Music Assistant command failed'})));await page.waitForTimeout(600);
 await expect(shell(page)).toHaveAttribute('data-footer','hidden');
 await expect(page.locator('.m2-attention-drop')).toBeVisible();await page.locator('.m2-attention-drop').click();
 const tray=page.locator('dialog.wall-notifications[open]');await expect(tray).toContainText('Music Assistant command failed');
 await tray.getByRole('button',{name:'Dismiss',exact:true}).click();
 await page.evaluate(()=>dispatchEvent(new Event('tunebox:open-notifications')));await expect(page.locator('dialog.wall-notifications[open]')).not.toContainText('Music Assistant command failed');
});
test('the bars glide in and out over about 0.7 s',async({page})=>{
 await prefs(page,{});await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
 const t=await page.evaluate(()=>[getComputedStyle(document.querySelector('.music2>.m2-header')).transitionDuration,getComputedStyle(document.querySelector('.music2>.m2-player')).transitionDuration]);
 expect(t[0]).toContain('0.7s');expect(t[1]).toContain('0.7s');
});
test('with nothing playing, Now Playing offers five large ways into the music',async({page})=>{
 await prefs(page,{});const state=await live(page);state.playback.playing=false;state.playback.queue=[{id:'none',title:'Nothing playing',artist:'Music Assistant',album:'',duration:null}];
 await page.goto(url);const start=page.getByRole('navigation',{name:'Start music'});await expect(start).toBeVisible();
 await expect(start.getByRole('button')).toHaveCount(5);await expect(page.locator('.seek-control')).toHaveCount(0);for(const b of await start.getByRole('button').all())expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(96);
 await page.screenshot({path:'test-results/music-start.png'});
 await start.getByRole('button',{name:'Radio',exact:true}).click();await expect(shell(page)).toHaveAttribute('data-page','library');await expect(page.getByRole('button',{name:'Radio',pressed:true})).toHaveCount(1);
});
