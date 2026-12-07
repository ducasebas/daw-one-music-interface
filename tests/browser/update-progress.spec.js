import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {progressMaintenance} from '../../deploy/ota/maintenance.mjs';
// 3.16.3: the independent update page keeps its clock running and explains a lost connection instead of freezing.
const html=readFileSync('deploy/manager/progress.html','utf8').replaceAll('__TUNEBOX_FRAME_TOKEN__','x').replace('__TUNEBOX_DISPLAY_ATTRIBUTE__','data-tunebox-kiosk="true"');
test('the update page keeps counting and offers a way back when the update service stops answering',async({page})=>{
 let up=true;const started=new Date(Date.now()-90000).toISOString();
 await page.route('http://tunebox.test/**',route=>{const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:html});
  if(path==='/status')return up?route.fulfill({json:{status:'installing',startedAt:started,typicalSeconds:118,available:{label:'GUI 9.9.9 · TEST',notes:'Test notes.'}}}):route.abort();
  return route.fulfill({status:204,body:''});});
 await page.clock.install();
 await page.goto('http://tunebox.test/?display=dsi-production&panel=wall-16-10');
 await expect(page.locator('#phase')).toHaveText('Installing update');await expect(page.locator('#time')).toContainText('Elapsed 1:3');
 await expect(page.locator('#screen-hint')).toContainText('may briefly flicker or go dark');
 up=false;await page.clock.runFor(10000);
 await expect(page.locator('#phase')).toHaveText('Installing update');await expect(page.locator('#time')).toContainText('Elapsed 1:4');
 await page.clock.runFor(15000);
 await expect(page.locator('#phase')).toHaveText('No contact with the update service');await expect(page.locator('#hint')).toContainText('do not switch it off');await expect(page.locator('#retry')).toBeHidden();
 await expect(page.locator('#screen-hint')).toBeVisible();
 await page.clock.runFor(170000);
 await expect(page.locator('#hint')).toContainText('returns to the previous version by itself');await expect(page.locator('#retry')).toHaveText('Back to TuneBox');await expect(page.locator('#retry')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.dataset.tuneboxKiosk)).toBe('true');
 up=true;await page.clock.runFor(2000);await expect(page.locator('#phase')).toHaveText('Installing update');await expect(page.locator('#retry')).toBeHidden();
});
test('system maintenance shows its current step and retains an actionable failure after the old app recovers',async({page})=>{
 let state={status:'installing',appReady:false,maintenance:{step:'progress',status:'running',label:'Updating the update screen'}};
 await page.route('http://tunebox.test/**',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:html});
  if(path==='/status')return route.fulfill({json:state});return route.fulfill({status:204,body:''});
 });
 await page.goto('http://tunebox.test/?display=dsi-production&panel=wall-16-10');
 await expect(page.locator('#phase')).toHaveText('Installing update');await expect(page.locator('#detail')).toHaveText('Updating the update screen');
 state={status:'error',appReady:true,error:'System maintenance stopped: Updating display services. The previous app remains available.',maintenance:{step:'failed',status:'failed',label:'System maintenance failed'}};
 await expect(page.locator('#phase')).toHaveText('Update incomplete');await expect(page.locator('#detail')).toHaveText(state.error);
 await expect(page.getByRole('button',{name:'Back to TuneBox'})).toBeVisible();await expect(page).toHaveURL(/tunebox\.test/);
 await expect(page.locator('progress')).toBeVisible();
});
test('a new accepted installation replaces old failure copy with live progress and still shows a genuine new failure',async({page})=>{
 const previous={step:'failed',status:'failed',label:'System maintenance failed',failedStep:'checking',release:'old'};
 let phase='downloading',failure=null;
 const status=()=>{const maintenance=progressMaintenance(failure||previous,{phase,release:'new',started:true});return {status:phase,...(maintenance?{maintenance}:{}),...(phase==='error'?{error:'System maintenance stopped: Updating display services. The previous app has been kept.',appReady:true}:{})};};
 await page.route('http://tunebox.test/**',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:html});
  if(path==='/status')return route.fulfill({json:status()});return route.fulfill({status:204,body:''});
 });
 await page.clock.install();await page.goto('http://tunebox.test/?display=dsi-production&panel=wall-16-10');
 await expect(page.locator('#phase')).toHaveText('Downloading update');
 await expect(page.locator('#detail')).not.toContainText('System maintenance failed');
 phase='installing';await page.clock.runFor(1500);await expect(page.locator('#phase')).toHaveText('Installing update');
 await expect(page.locator('#detail')).not.toContainText('System maintenance failed');
 failure={step:'network',status:'running',label:'Updating system settings',release:'new'};await page.clock.runFor(1500);await expect(page.locator('#detail')).toHaveText('Updating system settings');
 phase='error';failure={step:'failed',status:'failed',label:'System maintenance failed',release:'new'};await page.clock.runFor(1500);
 await expect(page.locator('#phase')).toHaveText('Update incomplete');await expect(page.locator('#detail')).toContainText('Updating display services');
 expect(previous.failedStep).toBe('checking');
});
