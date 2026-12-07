import {expect} from '@playwright/test';
/** 3.28.5: the wall footer has no slider or percentage. A press on − that is cancelled before it becomes a step opens
 * the volume pop-up without changing the volume (a quick tap would move one step). */
export async function openVolume(page){
 const popup=page.getByRole('group',{name:'Volume',exact:true});
 if(await popup.isVisible())return popup;
 await page.locator('.m2-player .touch-volume-step').first().evaluate(b=>{const o={pointerId:97,bubbles:true,cancelable:true,button:0,isPrimary:true,pointerType:'touch'};b.dispatchEvent(new PointerEvent('pointerdown',o));b.dispatchEvent(new PointerEvent('pointercancel',o));});
 await expect(popup).toBeVisible();return popup;
}
