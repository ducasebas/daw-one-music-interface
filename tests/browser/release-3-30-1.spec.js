import {test,expect,devices} from '@playwright/test';
import {remoteView} from '../../server/remote-control.js';
// 3.30.1 (owner, 18 December 2026): the phone remote gets Like and Screen rest; guest phones see owner-only actions
// and TuneBox settings greyed. On the wall: no Discover tab with Music Assistant, touch-sized library bar and pages,
// a brand that turns bold once ready, no remove button on the playing song, and Retro ride only in Settings.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
const key='c'.repeat(64);
function phoneView(extra={}){
 const queue=[{title:'Holocene',artist:'Bon Iver',duration:337,mediaKey:'library://track/1'},{title:'Towers',artist:'Bon Iver',duration:188}];
 return {...remoteView({mode:'music-assistant',sources:{active:'music-assistant'},controlTarget:{playerId:'room',revision:'d'.repeat(64)},musicAssistant:{status:'connected',volumeLimit:40},musicLikes:{available:true,key,state:'ready',accounts:[]},device:{displayAwake:true},preferences:{prefs:{keepPlaying:true}},playback:{connected:true,playing:true,volume:20,index:0,position:60,capabilities:['seek'],queue}},{}),phones:1,...extra};
}
async function phone(browser,role,routes={}){
 const ctx=await browser.newContext({...devices['iPhone 13'],browserName:undefined,defaultBrowserType:undefined,baseURL:'http://127.0.0.1:5173',reducedMotion:'reduce'});const page=await ctx.newPage();
 let view=phoneView();const calls=[];
 await page.route('**/api/remote/session',r=>r.fulfill({json:{paired:true,name:'Kitchen',role}}));
 await page.route('**/api/remote/events',r=>r.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify(view)+'\n\n'}));
 for(const path of ['like','display','keep-playing'])await page.route('**/api/remote/'+path,r=>{const body=r.request().postDataJSON();calls.push([path,body]);if(path==='display')view={...view,display:{awake:body.action!=='rest'}};if(path==='like')view={...view,like:{...view.like,state:'liked'}};return r.fulfill({json:path==='like'?{accepted:true,key,state:view}:view});});
 await page.goto('/remote.html');
 return {page,calls,ctx};
}

test('an owner phone likes the playing song and rests the screen',async({browser})=>{
 const {page,calls,ctx}=await phone(browser,'owner');
 const like=page.getByRole('button',{name:'Like this song',exact:true});await expect(like).toBeEnabled();
 await like.click();await expect.poll(()=>calls.filter(c=>c[0]==='like').map(c=>c[1])).toEqual([{key,target:{playerId:'room',revision:'d'.repeat(64)}}]);
 const rest=page.getByRole('button',{name:'Rest screen',exact:true});await expect(rest).toBeEnabled();await rest.click();
 await expect.poll(()=>calls.filter(c=>c[0]==='display').map(c=>c[1].action)).toEqual(['rest']);
 // 3.30.3: the screen can also be turned off completely.
 await page.getByRole('button',{name:'Screen off',exact:true}).click();await expect.poll(()=>calls.filter(c=>c[0]==='display').map(c=>c[1].action)).toEqual(['rest','off']);
 await page.getByRole('navigation',{name:'Remote sections'}).getByRole('button',{name:'More'}).click();
 await expect(page.getByText('Owner phone',{exact:true})).toBeVisible();
 await expect(page.getByRole('switch',{name:/^Keep playing/})).toBeEnabled();await expect(page.getByRole('button',{name:'Invite a phone'})).toBeEnabled();
 await page.getByRole('switch',{name:/^Keep playing/}).click();await expect.poll(()=>calls.filter(c=>c[0]==='keep-playing').map(c=>c[1])).toEqual([{enabled:false}]);
 await ctx.close();
});

test('a guest phone controls the music but sees Like, Screen rest and settings greyed',async({browser})=>{
 const {page,calls,ctx}=await phone(browser,'guest');
 await expect(page.getByRole('button',{name:'Like this song',exact:true})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Rest screen',exact:true})).toBeDisabled();await expect(page.getByRole('button',{name:'Screen off',exact:true})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Pause',exact:true})).toBeEnabled();
 await expect(page.getByText('Guests control the music. The owner can like songs, rest the screen and change settings.')).toBeVisible();
 await page.getByRole('navigation',{name:'Remote sections'}).getByRole('button',{name:'More'}).click();
 await expect(page.getByText('Guest phone',{exact:true})).toBeVisible();
 for(const control of [page.getByRole('switch',{name:/^Keep playing/}),page.getByRole('button',{name:'Invite a phone'}),page.getByRole('button',{name:'Screen rest photo'})])await expect(control).toBeDisabled();
 await expect(page.getByRole('button',{name:'Phone name'})).toBeEnabled();
 expect(calls).toEqual([]);
 await ctx.close();
});

test.describe('wall panel',()=>{
 test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
 async function wall(page){
  const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
  await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();
  await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',footerAutoHide:0}}}});
  await page.request.post('/api/scenario',{data:{name:'Playback'}});
 }
 test('Music Assistant hides Discover; the brand turns bold once ready; Now Playing has no effects button',async({page})=>{
  await wall(page);
  const state=await(await page.request.get('/api/state')).json();
  state.mode='music-assistant';state.sources={active:'music-assistant',switching:null};state.musicAssistant={connected:true,status:'connected',controlEnabled:true,playerId:'room'};
  await page.route('**/api/state',r=>r.fulfill({json:state}));await page.route('**/api/events',r=>r.fulfill({contentType:'text/event-stream',body:`data: ${JSON.stringify(state)}\n\n`}));
  await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});
  const nav=page.getByRole('navigation',{name:'Music navigation'});
  await expect(nav.getByRole('button',{name:'My music',exact:true})).toBeVisible();await expect(nav.getByRole('button',{name:'Discover',exact:true})).toHaveCount(0);
  const brand=page.locator('.m2-header .m2-brand');await expect(brand).toHaveAttribute('data-system','ready');
  expect(await brand.evaluate(b=>getComputedStyle(b,'::after').content)).toBe('none');
  await expect.poll(()=>brand.evaluate(b=>Number(getComputedStyle(b).fontWeight))).toBeGreaterThanOrEqual(700);
  await expect(page.getByRole('button',{name:'Visual effects',exact:true})).toHaveCount(0);
 });
 test('the playing song in the queue has no remove button, the others do',async({page})=>{
  await wall(page);await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
  await page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name:'Queue',exact:true}).click();
  const rows=page.locator('.m2-queue-row');await expect(rows.first()).toHaveAttribute('data-current','true');
  await expect(rows.first().getByRole('button',{name:/^Remove /})).toHaveCount(0);await expect(rows.nth(1).getByRole('button',{name:/^Remove /})).toBeEnabled();
  expect((await page.locator('.m2-heading h1').evaluate(h=>parseFloat(getComputedStyle(h).fontSize)))).toBeGreaterThanOrEqual(32);
 });
 test('the Settings overview tiles are low cards',async({page})=>{
  await wall(page);await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
  await page.getByRole('button',{name:'Settings'}).first().click();await expect(page.locator('.settings-overview')).toBeVisible();
  const tiles=page.locator('.settings-overview>.settings-categories>button');await expect(tiles).toHaveCount(6);
  for(const box of await tiles.evaluateAll(t=>t.map(b=>b.getBoundingClientRect().height)))expect(box).toBeLessThanOrEqual(152);
 });
});
