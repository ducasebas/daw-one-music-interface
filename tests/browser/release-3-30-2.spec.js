import {test,expect,devices} from '@playwright/test';
import {remoteView} from '../../server/remote-control.js';
// 3.30.2 (owner, 18 December 2026: "Ja voeg al je suggesties toe"): the phone remote also does Play along and Leave group,
// library browsing, playing or removing waiting songs, and the TuneBox look (visualizer, Retro ride) and crossfade.
// Owner-only parts are greyed on guest phones; sound/EQ stays on TuneBox.
const target={playerId:'room',revision:'d'.repeat(64)},revision='e'.repeat(64);
const room=(id,extra={})=>({id,name:id[0].toUpperCase()+id.slice(1),available:true,state:'idle',parentId:null,members:[],canGroup:true,canGroupWith:['tb'],provider:'squeezelite',type:'player',...extra});
function phoneView({joined=false}={}){
 const queue=[{id:'q1',title:'Holocene',artist:'Bon Iver',duration:337,mediaKey:'library://track/1'},{id:'q2',title:'Towers',artist:'Bon Iver'},{id:'q3',title:'Calgary',artist:'Bon Iver'}];
 const rooms={connected:true,controlEnabled:true,localId:'tb',localLimit:60,revision,busy:false,rooms:[room('tb',{volume:20,...(joined?{parentId:'kitchen'}:{})}),room('kitchen',{state:'playing',title:'Song',artist:'Band',...(joined?{members:['tb']}:{})})]};
 return {...remoteView({mode:'music-assistant',sources:{active:'music-assistant'},controlTarget:target,musicAssistant:{status:'connected',volumeLimit:40},device:{displayAwake:true},preferences:{prefs:{keepPlaying:true,visualizer:'off'}},playback:{connected:true,playing:true,volume:20,index:0,position:60,capabilities:['seek'],queue}},{rooms}),phones:1};
}
async function phone(browser,role){
 const ctx=await browser.newContext({...devices['iPhone 13'],browserName:undefined,defaultBrowserType:undefined,baseURL:'http://127.0.0.1:5173',reducedMotion:'reduce'});const page=await ctx.newPage();
 let view=phoneView();const calls=[];let fade={supported:true,kind:'global',scope:'all-players',enabled:false,seconds:6,min:1,max:15,step:1};
 await page.route('**/api/remote/session',r=>r.fulfill({json:{paired:true,name:'Kitchen',role}}));
 await page.route('**/api/remote/events',r=>r.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify(view)+'\n\n'}));
 await page.route('**/api/remote/queue',r=>{const body=r.request().postDataJSON();calls.push(['queue',body]);if(body.action==='remove')view={...view,playback:{...view.playback,queue:view.playback.queue.filter(i=>i.id!==body.id)}};return r.fulfill({json:view});});
 await page.route('**/api/remote/rooms',r=>{const body=r.request().postDataJSON();calls.push(['rooms',body]);view=phoneView({joined:body.action==='join'});return r.fulfill({json:view});});
 await page.route('**/api/remote/look',r=>{const body=r.request().postDataJSON();calls.push(['look',body]);view={...view,look:{...view.look,...(body.visualizer?{visualizer:body.visualizer}:{}),...(body.effects!==undefined?{effects:body.effects}:{})}};return r.fulfill({json:view});});
 await page.route('**/api/remote/crossfade',r=>{if(r.request().method()==='GET')return r.fulfill({json:fade});const body=r.request().postDataJSON();calls.push(['crossfade',body]);fade={...fade,...body};return r.fulfill({json:fade});});
 await page.route('**/api/remote/browse?*',r=>{const q=new URL(r.request().url()).searchParams;calls.push(['browse',Object.fromEntries(q)]);
  return r.fulfill({json:q.get('parent')?{items:[{id:'t1',type:'track',name:'Inside track',artist:'Band',available:true}],hasMore:false}:{items:[{id:'p1',type:'playlist',name:'Evening',artist:'',available:true}],hasMore:false}});});
 await page.route('**/api/remote/play',r=>{calls.push(['play',r.request().postDataJSON()]);return r.fulfill({json:view});});
 await page.goto('/remote.html');
 return {page,calls,ctx};
}
const tab=(page,name)=>page.getByRole('navigation',{name:'Remote sections'}).getByRole('button',{name}).click();

test('an owner phone plays along, edits the queue, browses the library and changes the TuneBox look',async({browser})=>{
 const {page,calls,ctx}=await phone(browser,'owner');
 const rooms=page.getByRole('region',{name:'Rooms'});
 await rooms.getByRole('button',{name:'Play along with Kitchen'}).click();
 await expect.poll(()=>calls.filter(c=>c[0]==='rooms').map(c=>c[1])).toEqual([{action:'join',targetId:'kitchen',revision}]);
 await expect(rooms.getByText('TuneBox plays along with Kitchen.')).toBeVisible();
 await rooms.getByRole('button',{name:'Leave group'}).click();
 await expect.poll(()=>calls.filter(c=>c[0]==='rooms').length).toBe(2);
 await tab(page,'Queue');
 await page.getByRole('button',{name:'Play this song: Calgary'}).click();
 await expect.poll(()=>calls.filter(c=>c[0]==='queue').map(c=>c[1])).toEqual([{action:'play',id:'q3',target}]);
 await page.getByRole('button',{name:'Remove from queue: Towers'}).click();
 await expect(page.getByRole('button',{name:'Remove from queue: Towers'})).toHaveCount(0);await expect(page.getByText('Removed from the queue')).toBeVisible();
 await tab(page,'Search');
 await page.getByRole('region',{name:'Browse'}).getByRole('button',{name:'Playlists'}).click();
 await expect(page.getByText('Evening')).toBeVisible();await page.getByRole('button',{name:'Open'}).click();
 await expect(page.getByText('Inside track')).toBeVisible();expect(calls.filter(c=>c[0]==='browse').map(c=>c[1])).toEqual([{type:'playlists',offset:'0'},{type:'playlists',offset:'0',parent:'p1'}]);
 await page.getByRole('button',{name:'Play now'}).click();await expect.poll(()=>calls.filter(c=>c[0]==='play').map(c=>c[1])).toEqual([{id:'t1',option:'replace'}]);
 await page.getByRole('button',{name:/^Back/}).click();await expect(page.getByText('Evening')).toBeVisible();
 await tab(page,'More');
 await page.getByRole('radiogroup',{name:'Sound visualizer'}).getByRole('radio',{name:'Spectrum'}).click();
 await expect(page.getByRole('radio',{name:'Spectrum'})).toHaveAttribute('aria-checked','true');
 await page.getByRole('switch',{name:/^Retro ride/}).click();await expect(page.getByRole('switch',{name:/^Retro ride/})).toHaveAttribute('aria-checked','true');
 await page.getByRole('switch',{name:/^Crossfade/}).click();await expect(page.getByRole('switch',{name:/^Crossfade/})).toHaveAttribute('aria-checked','true');
 await page.getByRole('button',{name:'Longer crossfade'}).click();
 expect(calls.filter(c=>c[0]==='look').map(c=>c[1])).toEqual([{visualizer:'spectrum'},{effects:true}]);
 await expect.poll(()=>calls.filter(c=>c[0]==='crossfade').map(c=>c[1])).toEqual([{enabled:true,seconds:6},{enabled:true,seconds:7}]);
 await expect(page.getByText('Sound and equalizer stay on TuneBox itself, so the amplifier is only changed there.')).toBeVisible();
 await ctx.close();
});

test('a guest phone may play a waiting song and browse, but rooms, removing and the TuneBox look are greyed',async({browser})=>{
 const {page,calls,ctx}=await phone(browser,'guest');
 await expect(page.getByRole('button',{name:'Play along with Kitchen'})).toBeDisabled();
 await tab(page,'Queue');
 await expect(page.getByRole('button',{name:'Remove from queue: Towers'})).toBeDisabled();
 await page.getByRole('button',{name:'Play this song: Towers'}).click();await expect.poll(()=>calls.filter(c=>c[0]==='queue').length).toBe(1);
 await tab(page,'More');
 for(const control of [page.getByRole('radio',{name:'Spectrum'}),page.getByRole('switch',{name:/^Retro ride/}),page.getByRole('switch',{name:/^Crossfade/})])await expect(control).toBeDisabled();
 expect(calls.filter(c=>['rooms','look','crossfade'].includes(c[0]))).toEqual([]);
 await ctx.close();
});
