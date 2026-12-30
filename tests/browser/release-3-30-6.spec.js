import {test,expect,devices} from '@playwright/test';
import {remoteView} from '../../server/remote-control.js';
// 3.30.6 (owner, 29 December 2026: "De queu besturen op die streepjes werkt niet goed"): on a phone a lifted row holds
// the page still (iPhone only honours a touchmove listener that was there before the finger came down), the song that
// Music Assistant already buffers has no grip, and nothing is dropped above it.
const target={playerId:'room',revision:'d'.repeat(64)};
function view(locked){
 const queue=[{id:'q1',title:'Now',artist:'A'},...Array.from({length:10},(_,i)=>({id:'q'+(i+2),title:'Song '+(i+2),artist:'B'}))];
 return remoteView({mode:'music-assistant',sources:{active:'music-assistant'},controlTarget:target,musicAssistant:{status:'connected',volumeLimit:40},device:{displayAwake:true},preferences:{prefs:{}},playback:{connected:true,playing:true,volume:20,index:0,position:0,upcoming:10,queue,track:queue[0],capabilities:[],locked}});
}
async function phone(browser,locked){
 const ctx=await browser.newContext({...devices['iPhone 13'],browserName:undefined,defaultBrowserType:undefined,baseURL:'http://127.0.0.1:5173',reducedMotion:'reduce'});const page=await ctx.newPage();
 const calls=[],v=view(locked);
 await page.route('**/api/remote/session',r=>r.fulfill({json:{paired:true,name:'Kitchen',role:'owner'}}));
 await page.route('**/api/remote/events',r=>r.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify(v)+'\n\n'}));
 await page.route('**/api/remote/queue',r=>{calls.push(r.request().postDataJSON());return r.fulfill({json:v});});
 await page.goto('/remote.html');await page.getByRole('navigation',{name:'Remote sections'}).getByRole('button',{name:'Queue'}).click();
 const cdp=await ctx.newCDPSession(page);
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
 return {page,calls,ctx,touch};
}
test('a long press on a phone row lifts it and the page holds still while it is dragged with a finger',async({browser})=>{
 const {page,calls,ctx,touch}=await phone(browser,0);
 const rows=page.locator('.remote-queue-list li');await expect(rows).toHaveCount(10);
 await page.evaluate(()=>{window.prevented=0;document.addEventListener('touchmove',e=>{if(e.defaultPrevented)window.prevented++;});});
 const a=await rows.nth(1).locator('strong').boundingBox(),b=await rows.nth(3).boundingBox();
 const x=a.x+a.width/2,y=a.y+a.height/2,scroll=await page.evaluate(()=>scrollY);
 await touch('touchStart',x,y);await page.waitForTimeout(600);
 await expect(rows.nth(1)).toHaveAttribute('data-dragging','');
 const to=b.y+b.height*.75;for(let i=1;i<=10;i++){await touch('touchMove',x,y+(to-y)*i/10);await page.waitForTimeout(16);}
 expect(await page.evaluate(()=>window.prevented)).toBeGreaterThan(0);
 expect(await page.evaluate(()=>scrollY)).toBe(scroll);
 await touch('touchEnd');
 await expect.poll(()=>calls).toEqual([{action:'move',id:'q3',shift:2,target}]);
 await ctx.close();
});
test('the buffered song has no grip and nothing goes above it',async({browser})=>{
 const {page,calls,ctx,touch}=await phone(browser,1);
 await expect(page.getByRole('button',{name:'Hold and drag to move: Song 2'})).toHaveCount(0);
 const grip=await page.getByRole('button',{name:'Hold and drag to move: Song 4'}).boundingBox(),first=await page.locator('.remote-queue-list li').first().boundingBox();
 const x=grip.x+grip.width/2,y=grip.y+grip.height/2;
 await touch('touchStart',x,y);for(let i=1;i<=10;i++){await touch('touchMove',x,y+(first.y-20-y)*i/10);await page.waitForTimeout(16);}
 await touch('touchEnd');
 await expect.poll(()=>calls).toEqual([{action:'move',id:'q4',shift:-1,target}]);
 await ctx.close();
});
