import {test,expect} from '@playwright/test';
import {chooseSettingsSection} from './settings-helpers.js';
// 3.28.7 (owner, 7 December 2026: "Is crossfader mogelijk?" — the option never appeared). Current Music Assistant keeps
// crossfade in its global queue settings; TuneBox now offers that, says it applies to all players, and explains when
// Music Assistant reports no crossfade instead of hiding the option silently.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function setup(page,initial){
 let state=initial;const posts=[];
 await page.route('**/api/music/crossfade',async r=>{
  if(r.request().method()==='POST'){const b=r.request().postDataJSON();posts.push(b);state={...state,enabled:b.enabled,...(b.mode?{mode:b.mode}:{}),...(b.enabled&&Number.isFinite(b.seconds)?{seconds:Math.round(b.seconds)}:{})};}
  return r.fulfill({json:state});
 });
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off'}}}});
 await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
 await chooseSettingsSection(page,'Playback',{open:true});
 return posts;
}
const globalState={supported:true,kind:'global',scope:'all-players',enabled:false,seconds:8,min:1,max:15,step:1,mode:'smart_crossfade',modes:['standard_crossfade','smart_crossfade']};
test('the global Music Assistant crossfade is offered with its type and length, and says it applies to all players',async({page})=>{
 const posts=await setup(page,globalState);
 const box=page.getByRole('checkbox',{name:'Crossfade between songs',exact:true});await expect(box).toBeVisible();await expect(box).not.toBeChecked();
 await expect(page.locator('.crossfade-setting')).toContainText('applies to all its players');
 await box.click();await expect(box).toBeChecked();expect(posts[0]).toEqual({enabled:true,seconds:1.2});
 // Smart: Music Assistant picks the length, so no slider.
 const type=page.getByLabel('Crossfade type',{exact:true});await expect(type).toHaveValue('smart_crossfade');
 await expect(page.getByLabel('Crossfade length',{exact:true})).toHaveCount(0);await expect(page.locator('.crossfade-setting')).toContainText('chooses the length per transition');
 await type.selectOption('standard_crossfade');await expect.poll(()=>posts.at(-1)).toMatchObject({enabled:true,mode:'standard_crossfade'});
 const length=page.getByLabel('Crossfade length',{exact:true});await expect(length).toBeVisible();await expect(length).toHaveAttribute('max','15');
 await box.click();await expect(box).not.toBeChecked();expect(posts.at(-1)).toEqual({enabled:false,seconds:1});await expect(page.getByRole('status').filter({hasText:'Crossfade off'})).toBeVisible();
});
test('when Music Assistant reports no crossfade, Playback says so instead of hiding it',async({page})=>{
 await setup(page,{supported:false,reason:'not-reported'});
 await expect(page.locator('.crossfade-setting[data-supported=false]')).toContainText('Music Assistant reports no crossfade setting for this player.');
 await expect(page.getByRole('checkbox',{name:'Crossfade between songs',exact:true})).toHaveCount(0);
});
test('without a Music Assistant connection the option stays out of the way',async({page})=>{
 await setup(page,{supported:false,reason:'not-connected'});
 await expect(page.locator('.crossfade-setting')).toHaveCount(0);
});
