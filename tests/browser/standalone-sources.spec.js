import {test,expect} from '@playwright/test';
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
const session='11111111-2222-4333-8444-555555555555';
// Request fixtures must remain owned by Playwright. Production worker behavior is checked separately.
test.use({viewport:{width:1280,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
async function fixture(page,source='spotify'){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken,headers={'X-TuneBox-Control':token};
 await page.request.post('/api/reset',{headers,data:{kind:'preferences',confirmed:true}});
 const prefs=await(await page.request.get('/api/preferences')).json();await page.request.post('/api/preferences',{headers,data:{revision:prefs.revision,patch:{setupCompleted:true,language:'en',prefs:{...prefs.prefs,startupAnimation:'off',visualizer:'off'}}}});
 await page.request.post('/api/scenario',{data:{name:'Playback'}});
 const state=await(await page.request.get('/api/state')).json();state.mode='standalone';state.preferences.setupCompleted=true;state.preferences.maxVolume=100;state.preferences.prefs={...state.preferences.prefs,volumeLimitConfigured:true};state.sources={active:source,switching:null,software:{busy:false}};state.musicAssistant={connected:false,controlEnabled:false};
 state.outputVolume={supported:true,sessionId:session,value:32,muted:false,setupRequired:false};state.spotify={active:source==='spotify',sessionId:session,installed:true,configured:true,supported:true,connected:true};
 state.playback={connected:source==='spotify',playing:source==='spotify',position:20,observedAt:Date.now(),index:0,capabilities:['pause','next','previous','seek'],playerName:'Spotify Connect',queue:[{id:'spotify:track:one',title:'Example standalone song',artist:'Example artist',album:'Example album',duration:180},{id:'spotify:track:two',title:'Another standalone song',artist:'Example artist',duration:150}],upcoming:1};
 const f={state,events:[],device:[],selects:[],headers};
 await page.addInitScript(()=>{window.EventSource=class{constructor(path){if(path==='/api/events')window.tbState=this;}close(){}addEventListener(){}removeEventListener(){}};});
 await page.route('**/api/state',r=>r.fulfill({json:state}));
 await page.route('**/api/event',async r=>{const e=r.request().postDataJSON();f.events.push(e);if(e.type==='volume')state.outputVolume.value=e.value;await r.fulfill({json:state});});
 await page.route('**/api/device',async r=>{const e=r.request().postDataJSON();f.device.push(e);if(e.command==='spotify-status')return r.fulfill({json:{supported:true,configured:true,installed:true,software:{phase:'ready',busy:false}}});if(e.command==='local-ma-status')return r.fulfill({json:{supported:true,dockerAvailable:false,capacity:{eligible:true,reasons:[]},installing:!!f.installing,job:{phase:f.installing?'packages':'idle'}}});if(e.command==='local-ma-install'){f.installing=true;return r.fulfill({json:{queued:true}});}return r.continue();});
 await page.route('**/api/sources/select',async r=>{f.selects.push(r.request().postDataJSON());if(f.selectGate)await f.selectGate;return r.fulfill({status:409,json:{error:'Finish the current operation first.'}});});
 await page.route('**/api/sources/spotify-link',r=>r.fulfill({json:{url:'http://127.0.0.1:3005/spotify-setup.html#'+'a'.repeat(64),expiresInSeconds:900}}));
 await page.goto(url);await expect(page.locator('.m2-player .touch-volume-step').first()).toBeVisible();return f;
}
const nav=page=>page.getByRole('navigation',{name:'Music navigation'});
test('Spotify shows only its source navigation, sends source-bound transport and retains exact local volume',async({page},info)=>{
 const f=await fixture(page);await expect(nav(page).getByRole('button',{name:'Search',exact:true})).toHaveCount(0);await expect(nav(page).getByRole('button',{name:'Rooms',exact:true})).toHaveCount(0);await expect(page.locator('.m2-keep-playing')).toHaveCount(0);await expect(page.locator('.m2-visualizer-toggle')).toHaveCount(0);
 await page.getByRole('button',{name:'Next track',exact:true}).click();await expect.poll(()=>f.events.at(-1)).toMatchObject({type:'next',sourceId:session});
 await page.getByRole('button',{name:'Volume up',exact:true}).click();await expect.poll(()=>f.events.some(e=>e.type==='volume'&&e.value===33&&e.outputId===session&&e.sourceId===session)).toBe(true);
 await expect(page.locator('.touch-volume-popup .ui-spinner')).toHaveCount(0);await expect(page.getByRole('slider',{name:'Volume',exact:true})).toHaveAttribute('aria-valuenow','33');
 await page.screenshot({path:info.outputPath('spotify-playing.png')});
});
test('Spotify restrictions disable only the unsupported transport actions and leave volume usable',async({page})=>{
 const f=await fixture(page);f.state.playback.capabilities=['pause'];f.state.spotify.connected=false;f.state.playback.connected=false;
 await page.evaluate(s=>window.tbState.onmessage({data:JSON.stringify(s)}),f.state);
 await expect(page.getByRole('button',{name:'Next track',exact:true})).toBeDisabled();await expect(page.getByRole('button',{name:'Volume up',exact:true})).toBeEnabled();await expect(page.getByText('Open Spotify on your phone and choose TuneBox in the device list.')).toBeVisible();
});
test('Spotify queue is readable and directs editing to Spotify without dead MA controls',async({page})=>{
 await fixture(page);await nav(page).getByRole('button',{name:'Queue',exact:true}).click();await expect(page.locator('.spotify-queue-item')).toHaveCount(2);await expect(page.locator('.m2-queue-row button')).toHaveCount(0);await expect(page.getByText('Manage the Spotify queue in the Spotify app. Available transport controls remain below.')).toBeVisible();
});
test('empty standalone setup has a source choice and no simulated music or library navigation',async({page})=>{
 const f=await fixture(page,'none');f.state.playback.queue=[{id:'source-empty',title:'Choose a music source',artist:'',duration:null}];await page.evaluate(s=>window.tbState.onmessage({data:JSON.stringify(s)}),f.state);
 await expect(nav(page).getByRole('button',{name:'Discover',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Play',exact:true})).toBeDisabled();await nav(page).getByRole('button',{name:'Music sources',exact:true}).click();await expect(page.getByRole('dialog',{name:'Music sources',exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:'Music Assistant on TuneBox'})).toBeVisible();await page.getByRole('button',{name:'Close',exact:true}).click();
});
test('source switch confirms local muting, shows pending feedback and recovers after failure',async({page})=>{
 const f=await fixture(page);await nav(page).getByRole('button',{name:'Music sources',exact:true}).click();await page.getByRole('button',{name:'Stop this input'}).click();const modal=page.getByRole('dialog',{name:'Switch music source',exact:true});await expect(modal).toBeVisible();let release;f.selectGate=new Promise(r=>release=r);await modal.getByRole('button',{name:'Switch source',exact:true}).click();await expect(modal.getByRole('button',{name:'Switch source',exact:true})).toHaveAttribute('aria-busy','true');release();await expect(modal).not.toBeVisible();await expect(page.getByText('Finish the current operation first.')).toBeVisible();expect(f.selects[0]).toEqual({source:'music-assistant',confirmed:true});
});
test('local MA setup is offered before Docker installation and keeps skip and progress visible',async({page},info)=>{
 await fixture(page,'none');await nav(page).getByRole('button',{name:'Music sources',exact:true}).click();await page.getByRole('button',{name:'Set up local server'}).click();const dialog=page.getByRole('dialog',{name:'Music Assistant setup',exact:true});await expect(dialog.getByRole('heading',{name:'Run Music Assistant on this Pi'})).toBeVisible();await expect(dialog.getByText('Docker and Compose will be installed from the system package repository after confirmation.')).toBeVisible();await dialog.getByRole('button',{name:'Install local server…'}).click();const modal=page.getByRole('dialog',{name:'Install local Music Assistant',exact:true});await modal.getByRole('checkbox').check();await modal.getByRole('button',{name:'Confirm installation'}).click();await expect(dialog.getByRole('progressbar')).toBeVisible();await expect(dialog.getByRole('button',{name:'Skip for now'})).toBeEnabled();await page.screenshot({path:info.outputPath('local-ma-install.png')});
});
test('Spotify setup produces a scoped phone QR with visible software state and no native file picker',async({page},info)=>{
 await fixture(page,'none');await nav(page).getByRole('button',{name:'Music sources',exact:true}).click();await page.locator('.source-options article').filter({has:page.getByRole('heading',{name:'Spotify Connect',exact:true})}).getByRole('button',{name:'Set up',exact:true}).click();const wizard=page.getByRole('dialog',{name:'Spotify Connect setup',exact:true});await wizard.getByRole('button',{name:'Update Spotify software or key'}).click();await expect(wizard.locator('.source-phone-setup')).toBeVisible();await expect(wizard.locator('input[type=file]')).toHaveCount(0);await expect(wizard.getByRole('button',{name:'Finish later'})).toBeEnabled();await page.screenshot({path:info.outputPath('spotify-phone-setup.png')});
});
