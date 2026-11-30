import {test,expect} from '@playwright/test';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce'});
const id='4uLU6hMCjMI75M1A2tKUQC';
async function prefs(page,patch){const t=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':t};await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});const p=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:p.revision,patch:{setupCompleted:true,prefs:{...p.prefs,startupAnimation:'off',...patch(p.prefs)}}}});await page.request.post('/api/scenario',{data:{name:'Playback'}});}
async function musicAssistant(page,playback={}){
 await page.route('**/api/events',r=>r.abort());
 await page.route('**/api/state',async r=>{const s=await(await page.request.get('/api/state')).json();const q=[...s.playback.queue];q[s.playback.index||0]={...q[s.playback.index||0],mediaKey:'a'.repeat(64),spotifyUrl:'https://open.spotify.com/track/'+id};await r.fulfill({json:{...s,mode:'music-assistant',musicAssistant:{...(s.musicAssistant||{}),connected:true},playback:{...s.playback,queue:q,queueId:'pi',...playback}}});});
}
// 3.19
test('Share shows a Spotify QR for the song, the owner\'s playlist and message; the visualizer switch is an icon',async({page})=>{
 await prefs(page,()=>({share:{message:'Welkom bij TuneBox!',playlistUrl:'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M'}}));
 await musicAssistant(page);
 await page.route('**/api/share/playlist',r=>r.fulfill({json:{url:'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',playlist:{name:'Zondagmiddag',tracks:48,artists:['Bon Iver','Phoebe Bridgers','Novo Amor','Ben Howard'],songs:[{title:'Holocene',artist:'Bon Iver'},{title:'Motion Sickness',artist:'Phoebe Bridgers'},{title:'Anchor',artist:'Novo Amor'}],genres:['indie folk','singer-songwriter'],artwork:null}}}));
 await page.goto(url);
 const viz=page.getByRole('button',{name:'Switch visualizer',exact:true});await expect(viz).toHaveText('');await expect(viz).toHaveAttribute('aria-pressed','false');
 await page.getByRole('button',{name:'Share',exact:true}).click();
 const dialog=page.locator('.share-dialog');await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('img',{name:'This song in Spotify'})).toBeVisible();await expect(dialog).toContainText('Welkom bij TuneBox!');
 await page.screenshot({path:test.info().outputPath('share-song.png')});
 await dialog.getByRole('button',{name:'Playlist',exact:true}).click();await expect(dialog.getByRole('img',{name:'Playlist in Spotify'})).toBeVisible();await expect(dialog).toContainText('Zondagmiddag');await expect(dialog).toContainText('Holocene');await expect(dialog).toContainText('48 songs');
 await page.screenshot({path:test.info().outputPath('share.png')});
});
test('the radio footer icon stays highlighted while Music Assistant reports radio mode',async({page})=>{
 await prefs(page,()=>({}));await musicAssistant(page,{radio:true});
 await page.goto(url);await expect(page.locator('.m2-player>.m2-radio')).toHaveAttribute('aria-pressed','true');
});
