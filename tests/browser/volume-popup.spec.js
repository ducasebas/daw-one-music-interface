import {test,expect} from '@playwright/test';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function setup(page,prefs={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',...prefs}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 // A known start: unmuted at 32 % (mute and volume outlive the scenario).
 await page.request.post('/api/event',{headers,data:{type:'mute',value:false}});await page.request.post('/api/event',{headers,data:{type:'volume',value:32}});
 await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
}
test.afterEach(async({page})=>{const token=(await(await page.request.get('/api/updates')).json()).controlToken;await page.request.post('/api/event',{headers:{'X-TuneBox-Control':token},data:{type:'mute',value:false}});});
const footer=page=>page.locator('.m2-player');
const popup=page=>page.getByRole('group',{name:'Volume'});
test('3.28.5: the footer has only two large volume buttons; the slider appears top centre while adjusting and closes by itself',async({page})=>{
 await setup(page,{volumePopupMs:1500});
 const up=footer(page).getByRole('button',{name:'Volume up'}),down=footer(page).getByRole('button',{name:'Volume down'});
 await expect(up).toBeVisible();await expect(down).toBeVisible();
 // Clearly volume buttons: a speaker icon with − / +, large enough for a thumb; no percentage, no slider, no Keep playing.
 await expect(up.locator('.tb-icon')).toHaveCount(1);await expect(down.locator('.tb-icon')).toHaveCount(1);
 const box=await up.boundingBox();expect(box.width).toBeGreaterThanOrEqual(96);expect(box.height).toBeGreaterThanOrEqual(80);
 await expect(footer(page).locator('.touch-volume-readout')).toHaveCount(0);await expect(footer(page)).not.toContainText('%');
 await expect(page.getByRole('slider',{name:'Volume'})).toHaveCount(0);
 await expect(footer(page).locator('.m2-keep-playing')).toHaveCount(0);
 const before=(await(await page.request.get('/api/state')).json()).audio.volume;
 await up.click();
 await expect(popup(page)).toBeVisible();
 const slider=popup(page).getByRole('slider',{name:'Volume'});await expect(slider).toBeVisible();
 await expect(slider).toHaveAttribute('aria-valuenow',String(before+1));
 await expect(popup(page)).not.toContainText('%');
 const p=await popup(page).boundingBox();
 expect(Math.abs(p.x+p.width/2-640)).toBeLessThan(4);expect(p.y).toBeLessThan(200);expect(p.y+p.height).toBeLessThan((await footer(page).boundingBox()).y);
 // It closes by itself after the chosen time.
 await expect(popup(page)).toBeHidden({timeout:3000});
 await expect(page.getByRole('slider',{name:'Volume'})).toHaveCount(0);
});
test('3.28.5: above the safe level the pop-up warns in the skin colours, and a tap outside closes it',async({page})=>{
 await setup(page,{volumePopupMs:6000,volumeDragLimit:30});
 await footer(page).getByRole('button',{name:'Volume up'}).click();
 await expect(popup(page)).toHaveAttribute('data-warning','true');
 await expect(popup(page).locator('.touch-volume-popup-note')).toHaveText(/Loud: above 30%/);
 await page.mouse.click(1100,470);
 await expect(popup(page)).toBeHidden();
});
test('3.28.5: mute lives in the pop-up and the footer says Muted',async({page})=>{
 await setup(page,{volumePopupMs:1500});
 await footer(page).getByRole('button',{name:'Volume down'}).click();
 await popup(page).getByRole('button',{name:'Mute'}).click();
 await expect(popup(page).getByRole('button',{name:'Unmute'})).toHaveAttribute('aria-pressed','true');
 await expect(popup(page).locator('.touch-volume-popup-note')).toHaveText('Muted');
 // Once the pop-up has closed, the footer line keeps saying so.
 await expect(popup(page)).toBeHidden({timeout:4000});
 await expect(footer(page).locator('.touch-volume-status')).toContainText('Muted');
});
test('3.30.5: dragging the pop-up slider keeps the thumb under the finger, also with gentle speakers',async({page})=>{
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await setup(page,{volumePopupMs:8000,volumeDragLimit:100});
 const p=await(await page.request.get('/api/preferences')).json(),before=p.speakers?.sensitivity;
 const sensitivity=async value=>{const q=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:q.revision,patch:{speakers:{...q.speakers,sensitivity:value}}}});};
 await sensitivity('gentle');
 try{
 await footer(page).getByRole('button',{name:'Volume down'}).click();
 const thumb=popup(page).locator('.touch-volume-track>i');await expect(thumb).toBeVisible();
 const a=await thumb.boundingBox(),x=a.x+a.width/2,y=a.y+a.height/2;
 await page.mouse.move(x,y);await page.mouse.down();
 for(const dx of [-40,-80,-121,-163]){
  await page.mouse.move(x+dx,y,{steps:4});
  const b=await thumb.boundingBox();expect(Math.abs(b.x+b.width/2-(x+dx))).toBeLessThan(3);
 }
 await page.mouse.up();
 }finally{await sensitivity(before??'normal');}
});
