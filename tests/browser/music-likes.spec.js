import {test,expect} from '@playwright/test';
import {presets} from '../../shared/themes.js';
import {chooseSettingsSection} from './settings-helpers.js';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800}});

async function setup(page){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken;
 await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});
 const state=await(await page.request.get('/api/state')).json();
 state.mode='music-assistant';state.sources={active:'music-assistant',switching:null};
 state.musicAssistant={connected:true,controlEnabled:true,playerId:'room'};
 state.controlTarget={playerId:'room',revision:'b'.repeat(64)};
 state.musicLikes={available:true,key:'a'.repeat(64),state:'ready',title:'Current Song',artist:'Artist',accounts:[]};
 state.playback={...state.playback,connected:true,playing:true,index:0,capabilities:['pause','seek'],queue:[{id:'current',title:'Current Song',artist:'Artist',album:'Album',duration:200}]};
 await page.route('**/api/state',r=>r.fulfill({json:state}));
 await page.route('**/api/events',r=>r.fulfill({contentType:'text/event-stream',body:`data: ${JSON.stringify(state)}\n\n`}));
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});
 await page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name:'Now Playing',exact:true}).click();
 return state;
}

test('one heart submits the captured song once and becomes saved without playback commands',async({page})=>{
 const state=await setup(page),calls=[];
 await page.route('**/api/music/like',r=>{calls.push(r.request().postDataJSON());state.musicLikes.state='liked';return r.fulfill({json:{accepted:true,key:state.musicLikes.key,state:'pending'}});});
 const button=page.getByRole('button',{name:'Like this song',exact:true});await expect(button).toBeVisible();
 const box=await button.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
 await button.click();await expect(page.getByRole('button',{name:'Song liked in linked accounts',exact:true})).toBeDisabled({timeout:10000});
 expect(calls).toEqual([{key:'a'.repeat(64),target:state.controlTarget}]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(1280);
});

test('partial save explains each account without making the heart look fully saved',async({page})=>{
 const state=await setup(page);
 await page.route('**/api/music/like',r=>{state.musicLikes.state='partial';state.musicLikes.accounts=[{domain:'spotify',state:'saved'},{domain:'tidal',state:'no_match'}];return r.fulfill({json:{accepted:true,key:state.musicLikes.key,state:'pending'}});});
 await page.getByRole('button',{name:'Like this song',exact:true}).click();
 await expect(page.locator('.np-like [role=status]')).toHaveText('Spotify: Saved · Tidal: Recording not found',{timeout:10000});
 await expect(page.getByRole('button',{name:'Like this song',exact:true})).toHaveAttribute('aria-pressed','false');
});

test('a late response for the previous song never fills the new song heart',async({page})=>{
 const state=await setup(page);let release;
 await page.route('**/api/music/like',async r=>{await new Promise(resolve=>release=resolve);await r.fulfill({json:{accepted:true,key:'a'.repeat(64),state:'pending'}}).catch(()=>{});});
 await page.getByRole('button',{name:'Like this song',exact:true}).click();
 await expect(page.locator('.np-like button')).toHaveAttribute('aria-busy','true');
 state.musicLikes={...state.musicLikes,key:'c'.repeat(64),title:'Next Song'};state.playback.queue[0]={...state.playback.queue[0],id:'next',title:'Next Song'};
 await expect(page.locator('.m2-track h2')).toContainText('Next Song',{timeout:10000});release();
 await expect(page.locator('.np-like button')).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('.np-like button')).toBeEnabled();
});

test('missing AirPlay metadata hides the heart instead of liking the previous queue',async({page})=>{
 const state=await setup(page);state.musicLikes={available:false,key:null,state:'no_track'};
 await expect(page.locator('.np-like')).toHaveCount(0,{timeout:10000});
});

test('heart and partial-account feedback fit all six skins on the wall panel',async({page})=>{
 test.setTimeout(90000);
 const state=await setup(page);
 state.musicLikes.state='partial';state.musicLikes.accounts=[{domain:'spotify',state:'saved'},{domain:'tidal',state:'no_match'}];
 await expect(page.locator('.np-like [role=status]')).toContainText('Tidal: Recording not found',{timeout:10000});
 for(const skin of presets){
  await chooseSettingsSection(page,'Appearance',{open:true});
  await page.getByRole('button',{name:skin.name,exact:true}).click();
  const save=page.getByRole('button',{name:'Save',exact:true});
  if(await save.isEnabled())await save.click();
  state.preferences=await(await page.request.get('/api/preferences')).json();
  await page.goto(url);
  await page.locator('.startup-screen').waitFor({state:'hidden'});
  await expect(page.locator('.music2')).toHaveAttribute('data-theme',skin.id);
  const button=page.getByRole('button',{name:'Like this song',exact:true});await expect(button).toBeVisible();
  const box=await button.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(1280);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(1280);
 }
 await page.screenshot({path:'/private/tmp/tunebox-like-preview.png'});
});
