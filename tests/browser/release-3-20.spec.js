import {test,expect} from '@playwright/test';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800}});
const art='/api/artwork/'+'b'.repeat(64);
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#e2733d"/><stop offset="1" stop-color="#2b3a8f"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><circle cx="300" cy="300" r="140" fill="#0006"/></svg>';
async function prefs(page,patch={}){const t=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':t};await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',...patch}}}});await page.request.post('/api/scenario',{data:{name:'Playback'}});}
const song=(id,title)=>({id,title,artist:'Bon Iver',album:'For Emma, Forever Ago',duration:271,mediaKey:'a'.repeat(64),artwork:art,genres:['indie folk']});
async function live(page,first){
 const state=await(await page.request.get('/api/state')).json(),box={queue:first,radio:null};
 await page.route('**/api/events',r=>r.abort());
 await page.route('**/api/artwork/**',r=>r.fulfill({contentType:'image/svg+xml',body:svg}));
 await page.route('**/api/state',r=>r.fulfill({json:{...state,mode:'music-assistant',musicAssistant:{...(state.musicAssistant||{}),connected:true,controlEnabled:true},playback:{...state.playback,connected:true,playing:true,queue:box.queue,index:0,queueId:'pi',radio:box.radio,capabilities:['volume_set']}}}));
 return box;
}
// 3.20
test('tapping the cover turns it over to album and artist facts',async({page})=>{
 await prefs(page);await live(page,[song('q1','Skinny Love')]);
 let asked='';await page.route('**/api/library/about?*',r=>{asked=r.request().url();return r.fulfill({json:{about:{album:{name:'For Emma, Forever Ago',year:2008,type:'album',label:'Jagjaguwar',text:'Recorded over three winter months in a remote cabin in northwestern Wisconsin.',source:'Wikipedia'},artist:{name:'Bon Iver',text:'Bon Iver is the project of singer-songwriter Justin Vernon.'},genres:['indie folk','chamber folk'],popularity:71}}});});
 await page.goto(url);
 const cover=page.locator('.m2-playing>.real-artwork');await expect(cover).toHaveClass(/artwork-flippable/);
 await cover.click();await expect(cover).toHaveAttribute('data-flipped','true');
 const back=cover.locator('.album-back');await expect(back).toContainText('2008 · Album · Jagjaguwar');await expect(back).toContainText('remote cabin');await expect(back).toContainText('Justin Vernon');await expect(back).toContainText('chamber folk');await expect(back.locator('.album-back-source')).toHaveText(['Source: Wikipedia']);
 expect(new URL(asked).searchParams.get('lang')).toBe('en');
 await page.waitForTimeout(900);await page.screenshot({path:test.info().outputPath('album-back.png')});
 await cover.click();await expect(cover).not.toHaveAttribute('data-flipped','true');
});
test('Display has a switch for album stories from Wikipedia, on by default',async({page})=>{
 await prefs(page);await page.goto(url);
 expect((await(await page.request.get('/api/preferences')).json()).prefs.albumStories).toBe('on');
});
test('the cover back degrades to what the song tells when Music Assistant has no facts',async({page})=>{
 await prefs(page);await live(page,[song('q1','Skinny Love')]);
 await page.route('**/api/library/about?*',r=>r.fulfill({json:{about:null}}));
 await page.goto(url);const cover=page.locator('.m2-playing>.real-artwork');await cover.click();
 await expect(cover.locator('.album-back')).toContainText('For Emma, Forever Ago');await expect(cover.locator('.album-back')).toContainText('4:31');
 await expect(cover.locator('.album-back')).toContainText('no story about this album');
});
test('track radio starts in one tap, keeps the song, shows a label and stays lit until the queue is replaced',async({page})=>{
 await prefs(page);const box=await live(page,[song('q1','Skinny Love'),song('q2','Flume')]);
 await page.route('**/api/library/radio',async r=>{box.queue=[song('q1','Skinny Love'),song('r2','Holocene'),song('r3','Re: Stacks')];const s=await(await page.request.get('/api/state')).json();await r.fulfill({json:{...s,mode:'music-assistant',musicAssistant:{...(s.musicAssistant||{}),connected:true,controlEnabled:true},playback:{...s.playback,connected:true,playing:true,queue:[song('q1','Skinny Love'),song('q2','Flume')],index:0,queueId:'pi',radio:false}}});});
 await page.goto(url);
 const radio=page.locator('.m2-player>.m2-radio');await expect(radio).toHaveAttribute('aria-pressed','false');
 await radio.click();
 await expect(radio).toHaveAttribute('aria-pressed','true');await expect(radio).toContainText('Radio');
 const badge=page.locator('.m2-track .track-radio-badge');await expect(badge).toContainText('Radio');await expect(badge).toContainText('from Skinny Love');
 await page.waitForTimeout(700);await page.screenshot({path:test.info().outputPath('track-radio.png')});
 // A tap while it is on shows what it is based on, without starting anything.
 // Music Assistant fills the queue with the radio songs (old window still in the reply), then plays on.
 await page.waitForTimeout(2500);await expect(radio).toHaveAttribute('aria-pressed','true');
 box.queue=[song('r2','Holocene'),song('r3','Re: Stacks'),song('r4','Towers')];
 await page.waitForTimeout(2500);await expect(radio).toHaveAttribute('aria-pressed','true');
 // Leaving and coming back keeps it.
 await page.reload();await expect(page.locator('.m2-player>.m2-radio')).toHaveAttribute('aria-pressed','true');
 // Someone plays an album: the queue is replaced and the highlight goes.
 box.queue=[song('a1','Woods'),song('a2','Blood Bank')];
 await expect(page.locator('.m2-player>.m2-radio')).toHaveAttribute('aria-pressed','false',{timeout:15000});await expect(page.locator('.track-radio-badge')).toHaveCount(0);
});
test('the search keyboard lies over the blurred current screen in the skin colours',async({page})=>{
 await prefs(page);await live(page,[song('q1','Skinny Love')]);
 await page.route('**/api/library?*',r=>r.fulfill({json:{items:[{id:'a',type:'track',name:'Holocene',artist:'Bon Iver',available:true},{id:'c',type:'artist',name:'Bon Iver',available:true}],hasMore:false}}));
 await page.goto(url);await page.locator('.m2-header').getByRole('button',{name:'Search',exact:true}).click();
 const keyboard=page.getByRole('dialog',{name:'Touch keyboard',exact:true});await keyboard.getByLabel('Keyboard entry',{exact:true}).fill('bon');
 await expect(keyboard.getByRole('region',{name:'Music suggestions'}).getByRole('button').first()).toBeVisible();
 const style=await keyboard.evaluate(e=>{const s=getComputedStyle(e);return {filter:s.backdropFilter,bg:s.backgroundColor};});
 expect(style.filter).toContain('blur');expect(style.bg).toMatch(/rgba?\(.*,\s*0?\.\d+\)|color\(srgb .* \/ 0?\.\d+\)/);
 await page.waitForTimeout(500);await page.screenshot({path:test.info().outputPath('search-keyboard.png')});
});
// 3.21.0 hotfix
test('with PCM measurement suspended, Now Playing has no visualizer even when one was chosen',async({page})=>{
 await prefs(page,{visualizer:'spectrum'});const state=await(await page.request.get('/api/state')).json();
 await page.route('**/api/events',r=>r.abort());
 await page.route('**/api/state',r=>r.fulfill({json:{...state,audioSuspended:true}}));
 await page.goto(url);await expect(page.locator('.m2-playing')).toBeVisible();
 await expect(page.getByRole('button',{name:'Switch visualizer',exact:true})).toHaveCount(0);
 await expect(page.locator('.m2-playing')).toHaveAttribute('data-visualizer','false');
 await expect(page.locator('.real-audio,.audio-visualizer')).toHaveCount(0);
});
// 3.22
test('Queue shows how many songs wait, and track radio animates while songs are being found',async({page})=>{
 await prefs(page);const box=await live(page,[song('q1','Skinny Love'),song('q2','Flume'),song('q3','Lump Sum')]);
 await page.goto(url);
 await expect(page.locator('.m2-header nav button[aria-label="Queue"] .m2-nav-badge')).toHaveText('2');
 let release;await page.route('**/api/library/radio',async r=>{await new Promise(res=>release=res);box.queue=[song('q1','Skinny Love')];const s=await(await page.request.get('/api/state')).json();await r.fulfill({json:{...s,mode:'music-assistant',musicAssistant:{...(s.musicAssistant||{}),connected:true,controlEnabled:true},playback:{...s.playback,connected:true,playing:true,queue:[song('q1','Skinny Love')],index:0,queueId:'pi',radio:false}}});});
 const radio=page.locator('.m2-player>.m2-radio');await radio.click();
 await expect(radio).toHaveAttribute('data-loading','true');await expect(radio).toHaveAttribute('aria-busy','true');
 // 3.28.7: the label waits until radio is on, so the footer buttons do not shift during the request.
 await expect(radio.locator('.track-radio-label')).toHaveCount(0);
 await page.waitForTimeout(400);await page.screenshot({path:test.info().outputPath('radio-loading.png')});
 release();
 // Music Assistant has not added songs yet: the mode is on and still finding songs.
 await expect(radio).toHaveAttribute('aria-pressed','true');await expect(radio).toContainText('Radio');await expect(page.locator('.track-radio-badge')).toHaveAttribute('data-loading','true');
 await expect(page.locator('.m2-header nav button[aria-label="Queue"] .m2-nav-badge')).toHaveCount(0);
 box.queue=[song('q1','Skinny Love'),song('r2','Holocene'),song('r3','Re: Stacks')];
 await expect(page.locator('.track-radio-badge')).not.toHaveAttribute('data-loading','true',{timeout:10000});
 await expect(radio).not.toHaveAttribute('data-loading','true');await expect(radio).toContainText('Radio');
});
test('the power dialog offers screen off and a hold-to-restart next to power off',async({page})=>{
 await prefs(page);await page.goto(url);
 await page.getByRole('button',{name:'Power off TuneBox',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Power off TuneBox'});await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('button',{name:'Restart TuneBox'})).toHaveText('Hold to restart');
 await dialog.getByRole('button',{name:'Restart TuneBox'}).click();await page.waitForTimeout(300);await expect(dialog).toBeVisible();
 await page.screenshot({path:test.info().outputPath('power-dialog.png')});
 await dialog.getByRole('button',{name:/Screen off/}).click();await expect(dialog).toBeHidden();
 await expect(page.locator('.sleep-surface')).toBeVisible();
});
// 3.23
test('songs added by track radio slide into the queue with a short note, and the Queue count pops',async({page})=>{
 await prefs(page);const box=await live(page,[song('q1','Skinny Love'),song('q2','Flume')]);box.radio=true;
 await page.goto(url);await page.getByRole('button',{name:'Queue',exact:true}).first().click();
 await expect(page.locator('.m2-queue-row')).toHaveCount(2);
 box.queue=[song('q1','Skinny Love'),song('q2','Flume'),song('r3','Holocene'),song('r4','Towers')];
 await expect(page.locator('.m2-queue-row[data-added]')).toHaveCount(2,{timeout:10000});
 await expect(page.locator('.m2-queue-added')).toHaveText('+2 added by track radio');
 await expect(page.locator('.m2-nav-badge')).toHaveAttribute('data-bump','true');
 await page.waitForTimeout(300);await page.screenshot({path:test.info().outputPath('queue-added.png')});
 await expect(page.locator('.m2-queue-row[data-added]')).toHaveCount(0,{timeout:8000});
 // A replaced queue is not an addition.
 box.radio=null;box.queue=[song('a1','Woods'),song('a2','Blood Bank')];
 await expect(page.locator('.m2-queue-row')).toHaveCount(2,{timeout:10000});await page.waitForTimeout(600);
 await expect(page.locator('.m2-queue-row[data-added]')).toHaveCount(0);
});
// 3.28.3 (owner, 7 December 2026): the album facts are fetched a few seconds after the song starts, so turning the
// cover shows them at once.
test('album facts are preloaded after a few seconds and appear at once when the cover turns',async({page})=>{
 await prefs(page);await live(page,[song('q1','Skinny Love')]);
 let asked=0,release;await page.route('**/api/library/about?*',async r=>{asked++;await r.fulfill({json:{about:{album:{name:'For Emma, Forever Ago',year:2008,type:'album',text:'Recorded over three winter months in a remote cabin.',source:'Wikipedia'},artist:{name:'Bon Iver'},genres:['indie folk']}}});});
 await page.goto(url);
 const cover=page.locator('.m2-playing>.real-artwork');await expect(cover).toHaveClass(/artwork-flippable/);
 await page.waitForTimeout(1500);expect(asked).toBe(0);
 await expect.poll(()=>asked,{timeout:9000}).toBe(1);
 await cover.click();await expect(cover).toHaveAttribute('data-flipped','true');
 const back=cover.locator('.album-back');await expect(back).toContainText('remote cabin',{timeout:300});
 await expect(back.locator('.album-back-note')).toHaveCount(0);expect(asked).toBe(1);
});
