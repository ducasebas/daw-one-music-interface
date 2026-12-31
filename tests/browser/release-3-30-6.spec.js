import {test,expect,devices} from '@playwright/test';
import {remoteView} from '../../server/remote-control.js';
import {chooseSettingsSection} from './settings-helpers.js';
// 3.30.6 (owner, 31 December 2026: "fix dit helemaal voor mij, niet zo veel stappen, doe het automatisch"):
// a built-in, read-only tick check on Settings → Sound: start, tap at each tick, read what coincided.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
const auth=async page=>({'X-TuneBox-Control':(await(await page.request.get('/api/updates')).json()).controlToken});
test.beforeEach(async({page})=>{
 const headers=await auth(page);await page.request.post('/api/diagnostics/ticks',{headers,data:{action:'cancel'}});
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off'}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
});
test.afterEach(async({page})=>{await page.request.post('/api/diagnostics/ticks',{headers:await auth(page),data:{action:'cancel'}});});
test('Settings → Sound starts the tick check, counts taps and shows the result',async({page})=>{
 await page.goto(url);await page.getByRole('button',{name:'Settings',exact:true}).click();
 await chooseSettingsSection(page,'Audio');
 const panel=page.getByRole('region',{name:'Find ticks'});
 await expect(panel).toContainText('Nothing about the sound changes.');
 await panel.getByRole('button',{name:'Start the tick check'}).click();
 const mark=panel.getByRole('button',{name:'I hear a tick'});
 await expect(mark).toBeVisible();expect((await mark.boundingBox()).height).toBeGreaterThanOrEqual(140);
 await mark.click();await page.waitForTimeout(400);await mark.click();
 await expect(panel.getByRole('status')).toContainText(/2 ticks marked · \d+ s left/);
 // The snapshot tells phones that a check runs.
 const state=await(await page.request.get('/api/state')).json();
 expect(state.tickCheck).toMatchObject({state:'running',ticks:2});
 await panel.getByRole('button',{name:'Stop and show the result'}).click();
 await expect(panel.locator('.tick-check-summary')).toBeVisible();
 await expect(panel).toContainText('2 ticks marked in');
 await expect(panel.getByRole('button',{name:'Measure again'})).toBeVisible();
});
test('the tick check refuses bad requests and needs this screen',async({page})=>{
 const headers=await auth(page);
 expect((await page.request.post('/api/diagnostics/ticks',{data:{action:'start'}})).status()).toBe(403);
 expect((await page.request.post('/api/diagnostics/ticks',{headers,data:{action:'mark'}})).status()).toBe(409);
 expect((await page.request.post('/api/diagnostics/ticks',{headers,data:{action:'start',seconds:5}})).status()).toBe(409);
 expect((await page.request.post('/api/diagnostics/ticks',{headers,data:{action:'loud'}})).status()).toBe(409);
 const started=await(await page.request.post('/api/diagnostics/ticks',{headers,data:{action:'start',seconds:30}})).json();
 expect(started).toMatchObject({state:'running',secondsLeft:30,ticks:0});
 const done=await(await page.request.post('/api/diagnostics/ticks',{headers,data:{action:'stop'}})).json();
 expect(done.state).toBe('done');expect(done.result.summary).toBe('no-ticks');
});
const phoneView=tickCheck=>remoteView({mode:'music-assistant',sources:{active:'music-assistant'},controlTarget:{playerId:'room',revision:'d'.repeat(64)},musicAssistant:{status:'connected',volumeLimit:40},device:{displayAwake:true},preferences:{prefs:{}},tickCheck,
 playback:{connected:true,playing:true,volume:20,index:0,position:0,upcoming:0,queue:[{id:'q1',title:'Now',artist:'A'}],capabilities:[]}});
async function phone(browser,role,tick){
 const ctx=await browser.newContext({...devices['iPhone 13'],browserName:undefined,defaultBrowserType:undefined,baseURL:'http://127.0.0.1:5173',reducedMotion:'reduce'});const page=await ctx.newPage();
 const calls=[],v=phoneView(tick);
 await page.route('**/api/remote/session',r=>r.fulfill({json:{paired:true,name:'Kitchen',role}}));
 await page.route('**/api/remote/events',r=>r.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify(v)+'\n\n'}));
 await page.route('**/api/remote/ticks',r=>{calls.push(r.request().postDataJSON());return r.fulfill({json:v});});
 await page.goto('/remote.html');
 return {page,calls,ctx};
}
test('an owner phone shows a large tick button on Now Playing while the check runs',async({browser})=>{
 const {page,calls,ctx}=await phone(browser,'owner',{state:'running',ticks:3,secondsLeft:120,summary:null});
 const mark=page.getByRole('button',{name:'I hear a tick'});
 await expect(mark).toBeVisible();expect((await mark.boundingBox()).height).toBeGreaterThanOrEqual(100);
 await expect(page.getByText(/3 ticks marked · \d+ s left/)).toBeVisible();
 await mark.click();
 await expect.poll(()=>calls).toEqual([{action:'mark'}]);
 await ctx.close();
});
test('an owner phone starts the check from More and reads the short result; a guest sees it greyed',async({browser})=>{
 const {page,calls,ctx}=await phone(browser,'owner',{state:'done',ticks:4,secondsLeft:0,summary:'none'});
 await expect(page.getByRole('button',{name:'I hear a tick'})).toHaveCount(0);
 await page.getByRole('navigation',{name:'Remote sections'}).getByRole('button',{name:'More'}).click();
 const card=page.getByRole('region',{name:'Find ticks'});
 await expect(card).toContainText('most likely electrical, not the software');
 await card.getByRole('button',{name:'Measure again'}).click();
 await expect.poll(()=>calls).toEqual([{action:'start'}]);
 await ctx.close();
 const guest=await phone(browser,'guest',{state:'idle',ticks:0,secondsLeft:0,summary:null});
 await guest.page.getByRole('navigation',{name:'Remote sections'}).getByRole('button',{name:'More'}).click();
 await expect(guest.page.getByRole('button',{name:'Start the tick check'})).toBeDisabled();
 await guest.ctx.close();
});
