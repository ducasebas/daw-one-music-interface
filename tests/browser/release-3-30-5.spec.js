import {test,expect} from '@playwright/test';
import {remoteView} from '../../server/remote-control.js';
// 3.30.5 (owner, 29 December 2026: "Ja alle drie toevoegen"): Undo after removing or moving a waiting song, the time left
// in the queue, and covers that fade in instead of popping in.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function queuePage(page){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',footerAutoHide:0}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
 await page.getByRole('navigation',{name:'Music navigation'}).getByRole('button',{name:'Queue',exact:true}).click();
 return page.locator('.m2-queue-row');
}
const serverQueue=async page=>(await(await page.request.get('/api/state')).json()).playback.queue.map(t=>t.title);
test('a removed song can be brought back within five seconds; otherwise it is removed',async({page})=>{
 const rows=await queuePage(page);await expect(rows).toHaveCount(3);
 const before=await serverQueue(page);
 await page.getByRole('button',{name:'Remove Near Light'}).click();
 await expect(page.getByRole('status').filter({hasText:'Removed Near Light'})).toBeVisible();
 await expect(rows.filter({hasText:'Near Light'})).toBeHidden();
 expect(await serverQueue(page)).toEqual(before);
 await page.getByRole('button',{name:'Undo'}).click();
 await expect(rows.filter({hasText:'Near Light'})).toBeVisible();
 await page.waitForTimeout(5600);expect(await serverQueue(page)).toEqual(before);
 await page.getByRole('button',{name:'Remove Near Light'}).click();
 await expect.poll(()=>serverQueue(page),{timeout:8000}).toEqual(before.filter(t=>t!=='Near Light'));
 await expect(page.getByRole('button',{name:'Undo'})).toHaveCount(0);
});
test('a moved song can be moved back with Undo, and the queue shows the time left',async({page})=>{
 const rows=await queuePage(page);
 await expect(page.locator('.m2-queue-left')).toHaveText(/\d+ min left/);
 const title=async i=>(await rows.nth(i).locator('strong').first().textContent()).trim();
 const second=await title(1),third=await title(2);
 const g=await rows.nth(2).getByRole('button',{name:/^Hold and drag/}).boundingBox(),r1=await rows.nth(1).boundingBox();
 await page.mouse.move(g.x+g.width/2,g.y+g.height/2);await page.mouse.down();await page.waitForTimeout(250);await page.mouse.move(g.x+g.width/2,r1.y+8,{steps:8});await page.mouse.up();
 await expect.poll(()=>title(1)).toBe(third);
 await expect(page.getByRole('status').filter({hasText:`Moved ${third}`})).toBeVisible();
 await page.getByRole('button',{name:'Undo'}).click();
 await expect.poll(()=>title(1)).toBe(second);
});
test('the phone remote shows the time left in the queue',()=>{
 const v=remoteView({mode:'simulation',playback:{connected:true,index:0,position:60,queue:[{id:'a',title:'A',duration:300},{id:'b',title:'B',duration:200},{id:'c',title:'C',duration:100}]}},{});
 expect(v.playback.queueLeft).toBe(540);
});
