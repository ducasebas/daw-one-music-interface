import {test,expect,devices} from '@playwright/test';
import {remoteView} from '../../server/remote-control.js';
// 3.30.4 (owner, 27 December 2026: "Wachtrij herschikken", "En een betere shuffle die via ma loopt"): waiting songs move
// up or down and the queue gets a balanced shuffle, on TuneBox and on owner phones (guests see it greyed).
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';

test.describe('wall panel',()=>{
 test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
 test('waiting songs move up and down, the playing song does not, and the queue shuffles',async({page})=>{
  const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
  await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();
  await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',footerAutoHide:0}}}});
  await page.request.post('/api/scenario',{data:{name:'Playback'}});
  await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
  await page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name:'Queue',exact:true}).click();
  const rows=page.locator('.m2-queue-row');await expect(rows.first()).toHaveAttribute('data-current','true');
  // 3.30.5: a grip of three lines; hold it and drag. The playing song has none.
  await expect(rows.first().getByRole('button',{name:/^Hold and drag/})).toHaveCount(0);
  const title=async i=>(await rows.nth(i).locator('strong').first().textContent()).trim();
  const second=await title(2);
  const drag=async(from,toY)=>{const g=await rows.nth(from).getByRole('button',{name:/^Hold and drag/}).boundingBox();await page.mouse.move(g.x+g.width/2,g.y+g.height/2);await page.mouse.down();await page.waitForTimeout(250);await page.mouse.move(g.x+g.width/2,toY,{steps:8});};
  await drag(2,(await rows.nth(1).boundingBox()).y+8);
  await expect(rows.nth(2)).toHaveAttribute('data-dragging','');
  await page.mouse.up();
  await expect.poll(()=>title(1)).toBe(second);
  // Above the playing song is not possible.
  await drag(1,(await rows.nth(0).boundingBox()).y-20);await page.mouse.up();
  await page.waitForTimeout(400);expect(await title(1)).toBe(second);
  // 3.30.5: a long press anywhere on a waiting row lifts it too; a quick tap does not.
  const third=await title(2),rb=await rows.nth(2).boundingBox(),r1=await rows.nth(1).boundingBox();
  await page.mouse.move(rb.x+300,rb.y+rb.height/2);await page.mouse.down();await page.waitForTimeout(600);
  await expect(rows.nth(2)).toHaveAttribute('data-dragging','');
  await page.mouse.move(rb.x+300,r1.y+8,{steps:8});await page.mouse.up();
  await expect.poll(()=>title(1)).toBe(third);
  const before=await page.locator('.m2-queue-row strong').allTextContents();
  await page.getByRole('button',{name:'Shuffle the queue'}).click();
  await expect.poll(async()=>(await page.locator('.m2-queue-row strong').allTextContents()).slice().sort().join('|')).toBe(before.slice().sort().join('|'));
  expect(await title(0)).toBe(before[0]);
  const box=await page.getByRole('button',{name:'Shuffle the queue'}).boundingBox();expect(box.height).toBeGreaterThanOrEqual(56);
 });
});

const target={playerId:'room',revision:'d'.repeat(64)};
function view(){
 const queue=[{id:'q1',title:'Now',artist:'A'},{id:'q2',title:'Two',artist:'B'},{id:'q3',title:'Three',artist:'C'},{id:'q4',title:'Four',artist:'D'}];
 return remoteView({mode:'music-assistant',sources:{active:'music-assistant'},controlTarget:target,musicAssistant:{status:'connected',volumeLimit:40},device:{displayAwake:true},preferences:{prefs:{}},playback:{connected:true,playing:true,volume:20,index:0,position:0,upcoming:3,queue,track:queue[0],capabilities:[]}});
}
async function phone(browser,role){
 const ctx=await browser.newContext({...devices['iPhone 13'],browserName:undefined,defaultBrowserType:undefined,baseURL:'http://127.0.0.1:5173',reducedMotion:'reduce'});const page=await ctx.newPage();
 const calls=[],v=view();
 await page.route('**/api/remote/session',r=>r.fulfill({json:{paired:true,name:'Kitchen',role}}));
 await page.route('**/api/remote/events',r=>r.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify(v)+'\n\n'}));
 await page.route('**/api/remote/queue',r=>{calls.push(r.request().postDataJSON());return r.fulfill({json:v});});
 await page.goto('/remote.html');await page.getByRole('navigation',{name:'Remote sections'}).getByRole('button',{name:'Queue'}).click();
 return {page,calls,ctx};
}
test('an owner phone moves waiting songs and shuffles the queue',async({browser})=>{
 const {page,calls,ctx}=await phone(browser,'owner');
 const grip=await page.getByRole('button',{name:'Hold and drag to move: Two'}).boundingBox(),four=await page.locator('.remote-queue-list li').nth(2).boundingBox();
 await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);await page.mouse.down();await page.waitForTimeout(250);
 await page.mouse.move(grip.x+grip.width/2,four.y+four.height-6,{steps:8});await page.mouse.up();
 await page.getByRole('button',{name:'Shuffle the queue'}).click();
 await expect.poll(()=>calls).toEqual([{action:'move',id:'q2',shift:2,target},{action:'shuffle',target}]);
 await expect(page.getByText('Shuffled: artists and albums are spread out, songs you just heard come last.')).toBeVisible();
 await ctx.close();
});
test('a guest phone sees moving and shuffling greyed',async({browser})=>{
 const {page,ctx}=await phone(browser,'guest');
 await expect(page.getByRole('button',{name:'Shuffle the queue'})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Hold and drag to move: Two'})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Play this song: Two'})).toBeEnabled();
 await ctx.close();
});
