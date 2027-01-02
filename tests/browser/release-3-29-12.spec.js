import {test,expect} from '@playwright/test';
// 3.29.11 (owner, 18 December 2026): "tunebox is playing its own music. stop it first then play along. doe dat
// automatisch, nu blijft het stil". 3.29.12 (owner, same day): 3.29.11 answered "the room change could not be
// confirmed"; the stop is now part of the one confirmed join.
const url='/?gui=2&screen=1&display=dsi-production&panel=wall-16-10';
test.use({viewport:{width:1280,height:800}});
const room=(id,state,extra={})=>({id,name:id==='pi'?'TuneBox':'Rivo',provider:'squeezelite',type:'player',available:true,state,volume:id==='pi'?20:100,muted:false,canVolume:true,canMute:true,canGroup:true,canGroupWith:['pi','rivo'],parentId:null,members:[],staticMembers:[],title:state==='playing'?'Near Light':'',artist:'Ólafur Arnalds',isLocal:id==='pi',...extra});
async function fixture(page,{reason='not-joined',local={}}={}){
 const token=(await(await page.request.get('/api/updates')).json()).controlToken;
 await page.request.post('/api/reset',{headers:{'X-TuneBox-Control':token},data:{kind:'preferences',confirmed:true}});await page.request.post('/api/scenario',{data:{name:'Playback'}});
 const s=await(await page.request.get('/api/state')).json();s.mode='music-assistant';s.musicAssistant={...s.musicAssistant,mode:'music-assistant',connected:true,controlEnabled:true,status:'connected',playerId:'rivo'};s.playback.connected=true;s.onboardingRequired=false;s.listening={name:'Rivo',reason};
 const data={configured:true,connected:true,controlEnabled:true,locked:false,localId:'pi',selectedId:'rivo',bootId:'boot-one',revision:'b'.repeat(64),limit:60,localLimit:25,rooms:[room('pi','idle',local),room('rivo','playing')],busy:false};
 const f={data,calls:[]};
 await page.addInitScript(()=>{try{localStorage.setItem('tunebox-startup-room-choice',JSON.stringify({bootId:'boot-one'}));}catch{}});
 await page.route('**/api/events',r=>r.abort());await page.route('**/api/state',r=>r.fulfill({json:s}));
 await page.route('**/api/rooms',async r=>{
  if(r.request().method()==='GET')return r.fulfill({json:data});
  const body=r.request().postDataJSON();f.calls.push(body);
  if(f.failJoin)return r.fulfill({status:409,json:{error:'The room change could not be confirmed. Check the current rooms before trying again.',rooms:data}});
  data.rooms[0].parentId='rivo';data.rooms[0].state='playing';data.rooms[1].members=['pi'];
  s.listening=null;const next={...s};return r.fulfill({json:{rooms:data,snapshot:next}});
 });
 await page.goto(url);await page.locator('.startup-screen').waitFor({state:'hidden'});return f;
}
const note=page=>page.locator('.listening-note').first();
const dialog=page=>page.getByRole('dialog',{name:'Play along',exact:true});
// 3.30.12 (owner): the Play along question opens by itself once per room; the note's button opens it again.
const openPlayAlong=async page=>{await expect(dialog(page)).toBeVisible({timeout:10000});};
test('when TuneBox plays its own music, Play along stops it and joins in one confirmed request',async({page})=>{
 const f=await fixture(page,{local:{state:'playing',title:'Own song'}});
 await openPlayAlong(page);
 await expect(dialog(page)).toContainText('TuneBox stops its own music first, then joins.');await expect(dialog(page)).not.toContainText('Stop it first, then play along');
 await dialog(page).getByRole('button',{name:'Join Rivo',exact:true}).click();await expect(dialog(page)).toHaveCount(0);
 expect(f.calls).toEqual([{action:'join',playerId:'pi',targetId:'rivo',revision:'b'.repeat(64),confirmed:true,stopOwn:true}]);
});
test('a join that cannot be confirmed keeps the dialog open with the reason',async({page})=>{
 const f=await fixture(page,{local:{state:'playing',title:'Own song'}});f.failJoin=true;
 await openPlayAlong(page);await dialog(page).getByRole('button',{name:'Join Rivo',exact:true}).click();
 await expect(dialog(page).getByRole('alert')).toContainText('could not be confirmed');expect(f.calls.map(c=>c.action)).toEqual(['join']);
});
test('an idle TuneBox joins without stopping anything',async({page})=>{
 const f=await fixture(page);
 await openPlayAlong(page);await dialog(page).getByRole('button',{name:'Join Rivo',exact:true}).click();await expect(dialog(page)).toHaveCount(0);
 expect(f.calls).toEqual([{action:'join',playerId:'pi',targetId:'rivo',revision:'b'.repeat(64),confirmed:true}]);
});
