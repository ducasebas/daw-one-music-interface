import {test,expect} from '@playwright/test';
const cap='b'.repeat(64);
test.use({viewport:{width:390,height:844},serviceWorkers:'block'});
async function mock(page,{installed=false}={}){
 const calls=[];let busy=false,done=installed;
 await page.route('**/api/sources/phone/**',async r=>{const action=r.request().url().split('/').pop();calls.push({action,header:r.request().headers()['x-tunebox-setup'],body:action==='upload'?null:r.request().postDataJSON?.()});
  if(action==='status'){const json={installed:done,configured:done,software:{busy,phase:busy?'packages':'idle'}};if(busy){busy=false;done=true;}return r.fulfill({json});}
  if(action==='upload'||action==='fetch')return r.fulfill({json:{sha256:(action==='fetch'?'d':'c').repeat(64)}});if(action==='install')busy=true;return r.fulfill({json:{ok:true}});});
 return calls;
}
test.describe('Dutch phone',()=>{
 test.use({locale:'nl-NL'});
 test('3.28.4: the Spotify phone setup is three short steps in the phone\'s language, with the same setup calls',async({page},info)=>{
  const calls=await mock(page);await page.goto('/spotify-setup.html#'+cap);
  await expect(page.getByRole('heading',{name:'1 · Je Spotify-sleutel'})).toBeVisible();await expect(page.getByRole('heading',{name:/2 ·/})).toBeHidden();
  await page.screenshot({path:info.outputPath('step1.png')});
  await page.getByRole('button',{name:'Volgende'}).click();await expect(page.locator('#status')).toHaveText('Plak eerst je sleutel.');
  await page.getByLabel('Plak de sleutel hier').fill('my-personal-key-1234567890');await page.getByRole('button',{name:'Volgende'}).click();
  await expect(page.getByRole('heading',{name:'2 · Spotify-download'})).toBeVisible();
  await page.locator('#archive').setInputFiles({name:'soloist-linux-arm64.tar.gz',mimeType:'application/gzip',buffer:Buffer.alloc(4096,1)});
  await expect(page.locator('#filename')).toHaveText('soloist-linux-arm64.tar.gz');
  await page.locator('section[data-step="2"]').getByRole('button',{name:'Volgende'}).click();
  await expect(page.getByRole('heading',{name:'3 · Installeren'})).toBeVisible();await page.screenshot({path:info.outputPath('step3.png')});
  await page.getByRole('button',{name:'Installeer Spotify op TuneBox'}).click();
  await expect(page.getByRole('heading',{name:'Klaar'})).toBeVisible({timeout:10000});await expect(page.getByText('Kies TuneBox.')).toBeVisible();
  await page.screenshot({path:info.outputPath('done.png')});
  const order=calls.map(c=>c.action).filter(a=>a!=='status');expect(order).toEqual(['configure','upload','install']);
  expect(calls.every(c=>c.header===cap)).toBe(true);
  expect(calls.find(c=>c.action==='configure').body).toEqual({name:'TuneBox',apiKey:'my-personal-key-1234567890',confirmed:true});
  expect(calls.find(c=>c.action==='install').body).toEqual({sha256:'c'.repeat(64),confirmed:true});
  await expect(page.locator('#key')).toHaveValue('');
 });
});
test('3.28.4: an already installed Spotify opens on the finish step; an expired link disables every button',async({page})=>{
 await mock(page,{installed:true});await page.goto('/spotify-setup.html#'+cap);
 await expect(page.getByRole('heading',{name:'Ready'})).toBeVisible();
 await page.goto('/spotify-setup.html');await expect(page.locator('#status')).toHaveText('Scan a fresh Spotify code on TuneBox.');
 await expect(page.getByRole('button',{name:'Next'})).toBeDisabled();
});
test('3.30.2: TuneBox can download Spotify itself, a plain .tar can be chosen, and the key link opens the Soloist key page',async({page})=>{
 const calls=await mock(page);await page.goto('/spotify-setup.html#'+cap);
 await expect(page.getByRole('link',{name:'Open Spotify to get the key'})).toHaveAttribute('href','https://developer.spotify.com/dashboard/soloist');
 await page.getByLabel('Paste the key here').fill('my-personal-key-1234567890');await page.getByRole('button',{name:'Next'}).click();
 await expect(page.locator('#archive')).toHaveAttribute('accept',/\.tar,/);
 await expect(page.getByRole('link',{name:'Download the file from Spotify'})).toHaveAttribute('href','https://soloist-builds.spotifycdn.com/soloist_release_arm64.tar.gz');
 await page.locator('#archive').setInputFiles({name:'soloist_release_arm64.tar',mimeType:'application/x-tar',buffer:Buffer.alloc(4096,1)});
 await expect(page.locator('#filename')).toHaveText('soloist_release_arm64.tar');
 await page.getByRole('button',{name:'Let TuneBox download it'}).click();
 await expect(page.getByRole('heading',{name:'3 · Install'})).toBeVisible();await expect(page.locator('#status')).toHaveText('TuneBox will fetch Spotify itself.');
 await page.getByRole('button',{name:'Install Spotify on TuneBox'}).click();
 await expect(page.getByRole('heading',{name:'Ready'})).toBeVisible({timeout:10000});
 expect(calls.map(c=>c.action).filter(a=>a!=='status')).toEqual(['configure','fetch','install']);
 expect(calls.find(c=>c.action==='install').body).toEqual({sha256:'d'.repeat(64),confirmed:true});
});
