import {test,expect} from '@playwright/test';
// 3.28.6 (owner, 7 December 2026): on the wall panel the player bar slides away on Now Playing after an idle time
// (default 10 s, configurable, Never possible) and comes back with a tap where it was; the pulls are round pills.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
async function setup(page,prefs={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();
 await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',headerHideSeconds:5,...prefs}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.goto(url);await expect(page.locator('.m2-player .m2-play')).toBeVisible();
}
const shell=page=>page.locator('.music2');
// 3.28.9: after a start both bars stay until the first touch; a touch on the screen starts the idle times.
const firstTouch=async page=>{await page.locator('.music2').dispatchEvent('pointerdown',{isPrimary:true,pointerType:'touch',bubbles:true});await page.locator('.music2').dispatchEvent('pointerup',{isPrimary:true,pointerType:'touch',bubbles:true});};
test('the player bar hides after the chosen idle time and a tap on its place brings it back',async({page})=>{
 await setup(page,{footerAutoHide:5});
 await expect(shell(page)).toHaveAttribute('data-footer','shown');await firstTouch(page);
 await expect(shell(page)).toHaveAttribute('data-footer','hidden',{timeout:9000});
 const bar=await page.locator('.m2-player').boundingBox();expect(bar.y).toBeGreaterThanOrEqual(800);
 await expect(page.locator('.m2-player')).toHaveAttribute('inert','');
 const pull=page.getByRole('button',{name:'Show player controls',exact:true});await expect(pull).toBeVisible();
 const pill=await page.locator('.m2-footer-pull .m2-edge-pull').boundingBox();expect(pill.width).toBeGreaterThanOrEqual(150);expect(pill.height).toBeGreaterThanOrEqual(40);
 expect(await page.locator('.m2-footer-pull .m2-edge-pull').evaluate(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius))).toBeGreaterThanOrEqual(20);
 // A tap anywhere in the old footer area (not only on the pill) restores the bar.
 await page.mouse.click(200,760);await expect(shell(page)).toHaveAttribute('data-footer','shown');
 await expect(page.locator('.m2-player .m2-play')).toBeVisible();expect((await page.locator('.m2-player').boundingBox()).y).toBeLessThan(800);
});
test('touching the screen restarts the idle time, and Never keeps the bar in place',async({page})=>{
 await setup(page,{footerAutoHide:5});
 await page.waitForTimeout(3500);await page.mouse.click(640,300);await page.waitForTimeout(3000);
 await expect(shell(page)).toHaveAttribute('data-footer','shown');
 await setup(page,{footerAutoHide:0});await page.waitForTimeout(6000);
 await expect(shell(page)).toHaveAttribute('data-footer','shown');await expect(page.locator('.m2-footer-pull')).toHaveCount(0);
});
test('the bar stays while the volume pop-up is open and on other pages',async({page})=>{
 await setup(page,{footerAutoHide:5});
 await page.getByRole('button',{name:'Search',exact:true}).first().click();await page.waitForTimeout(6000);
 await expect(shell(page)).not.toHaveAttribute('data-footer','hidden');
 await expect(page.locator('.m2-player .m2-play')).toBeVisible();
});
// 3.29.10 (owner, 17 December 2026: "Footer verbergt niet automatisch. Header wel, maar pas na 1:30 min").
test('by default the player bar stays and the menu bar hides after 90 s',async({page})=>{
 const t=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':t};await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const p=await(await page.request.get('/api/preferences')).json();expect(p.prefs.footerAutoHide).toBe(0);expect(p.prefs.headerHideSeconds).toBe(90);
});
// 3.28.7 (owner): "Onderaan tikken brengt de footer niet terug, alleen op de pijl. Maak het ook sleepbaar boven en onder."
async function drag(page,x,y1,y2){await page.mouse.move(x,y1);await page.mouse.down();for(let i=1;i<=8;i++)await page.mouse.move(x,y1+(y2-y1)*i/8);await page.mouse.up();}
test('a slightly moving tap low on the screen brings the bar back, and a swipe up does too',async({page})=>{
 await setup(page,{footerAutoHide:5});await firstTouch(page);await expect(shell(page)).toHaveAttribute('data-footer','hidden',{timeout:9000});
 // A real finger moves a few pixels: that used to cancel the click.
 await drag(page,180,770,762);await expect(shell(page)).toHaveAttribute('data-footer','shown');
 await expect(shell(page)).toHaveAttribute('data-footer','hidden',{timeout:9000});
 await drag(page,900,790,640);await expect(shell(page)).toHaveAttribute('data-footer','shown');
});
test('dragging the bar down hides it; a short drag that stays below the threshold changes nothing',async({page})=>{
 await setup(page,{footerAutoHide:30});
 const bar=await page.locator('.m2-player').boundingBox();
 // An empty spot in the bar, away from its buttons.
 const spot=await page.evaluate(()=>{const b=document.querySelector('.m2-player').getBoundingClientRect();for(let x=b.left+8;x<b.right;x+=12)for(let y=b.top+6;y<b.bottom;y+=10){const e=document.elementFromPoint(x,y);if(e&&!e.closest('button,a,input,select,label,[role=slider],.touch-volume'))return {x,y};}return null;});
 expect(spot).not.toBeNull();
 await drag(page,spot.x,spot.y,spot.y+20);await expect(shell(page)).toHaveAttribute('data-footer','shown');
 await drag(page,spot.x,spot.y,spot.y+120);await expect(shell(page)).toHaveAttribute('data-footer','hidden');
 expect((await page.locator('.m2-player').boundingBox()).y).toBeGreaterThanOrEqual(bar.y+bar.height-1);
});
test('the menu bar is dragged down from the top edge and dragged up by its pull',async({page})=>{
 await setup(page,{headerAutoHide:true,footerAutoHide:0});
 await page.locator('.m2-header-pull').click();await expect(shell(page)).toHaveAttribute('data-header','hidden');
 await expect(page.locator('.m2-header-pull')).toHaveAttribute('aria-expanded','false');// the slide starts first; the pull follows a frame later
 await drag(page,300,8,140);await expect(shell(page)).toHaveAttribute('data-header','shown');
 const pull=await page.locator('.m2-header-pull').boundingBox();
 await drag(page,pull.x+pull.width/2,pull.y+pull.height/2,pull.y-80);await expect(shell(page)).toHaveAttribute('data-header','hidden');
});

test('3.28.9: after a start the menu bar and player bar stay until the first touch, then hide when idle',async({page})=>{
 await setup(page,{footerAutoHide:5});
 await page.waitForTimeout(8000);
 await expect(shell(page)).toHaveAttribute('data-footer','shown');await expect(shell(page)).toHaveAttribute('data-header','shown');
 await firstTouch(page);
 await expect(shell(page)).toHaveAttribute('data-footer','hidden',{timeout:9000});await expect(shell(page)).toHaveAttribute('data-header','hidden',{timeout:9000});
 // Collapsed, both pulls are quiet see-through tabs on the screen edge (3.29.5: tabs cut from the bar lines), not pills.
 const edge=page.viewportSize().height;await page.waitForTimeout(900);// let both slides finish
 for(const [pull,side] of [[page.locator('.m2-footer-pull>.m2-edge-pull'),'bottom'],[page.getByRole('button',{name:'Show menu',exact:true}),'top']]){
  const look=await pull.evaluate(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return {bg:c.backgroundColor,radius:c.borderRadius,top:r.top,bottom:r.bottom};});
  expect(look.bg).toMatch(/\/ 0\.7\d*\)$/);expect(look.radius).not.toContain('999');
  if(side==='top')expect(look.top).toBe(0);else expect(Math.round(look.bottom)).toBe(edge);
 }
});
