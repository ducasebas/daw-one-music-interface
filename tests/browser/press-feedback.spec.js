import {test,expect} from '@playwright/test';
// 3.17.4: every button shows that it was pressed, also after a quick tap; swiping away cancels it.
test('buttons show a visible press, also after a quick tap, and a swipe cancels it',async({page})=>{
 await page.setViewportSize({width:1280,height:800});
 const token=(await(await page.request.get('/api/updates')).json()).controlToken;
 await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});
 const prefs=(await(await page.request.get('/api/preferences')).json());
 await page.request.post('/api/preferences',{headers:{'X-TuneBox-Control':token},data:{revision:prefs.revision,patch:{setupCompleted:true,prefs:{...prefs.prefs,startupAnimation:'off'}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 await page.goto('/?gui=2&screen=1&display=dsi-production&panel=wall-16-10');
 const button=page.getByRole('button',{name:'Next track',exact:true});await expect(button).toBeVisible();
 const box=await button.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 await page.mouse.move(x,y);await page.mouse.down();
 await expect(button).toHaveAttribute('data-pressed','true');
 const style=await button.evaluate(n=>{const s=getComputedStyle(n);return {scale:s.scale,shadow:s.boxShadow};});
 expect(style.scale).toBe('0.95');expect(style.shadow).toContain('inset');
 await page.mouse.up();
 expect(await button.getAttribute('data-pressed')).toBe('true');
 await expect(button).not.toHaveAttribute('data-pressed');
 // A finger that moves (scrolling a list, dragging) does not leave a pressed look behind.
 await page.mouse.move(x,y);await page.mouse.down();await expect(button).toHaveAttribute('data-pressed','true');
 await page.mouse.move(x,y+40);await expect(button).not.toHaveAttribute('data-pressed');await page.mouse.up();
});
