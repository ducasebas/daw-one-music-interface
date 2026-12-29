import test from 'node:test';
import assert from 'node:assert/strict';
import {balancedOrder,frontMoves,seeded,shuffleWindow} from '../shared/queue-order.js';
import {LiveMusicService} from '../server/ma-service.js';
import {DeviceRuntime as Runtime} from '../shared/runtime.js';

// 3.30.4 (owner, 27 December 2026: "Wachtrij herschikken", "En een betere shuffle die via ma loopt").
const songs=(artists,per)=>artists.flatMap(a=>Array.from({length:per},(_,i)=>({id:a+i,artist:a,album:a+(i%2?'-x':'-y'),key:'k'+a+i})));
const neighbours=(order,items)=>order.slice(1).filter((id,i)=>items.find(x=>x.id===id).artist===items.find(x=>x.id===order[i]).artist).length;

test('3.30.4: the balanced shuffle keeps every song once and spreads artists',()=>{
 const items=songs(['a','b','c','d'],6);
 for(let seed=1;seed<=20;seed++){
  const order=balancedOrder(items,{random:seeded(seed)});
  assert.deepEqual([...order].sort(),items.map(i=>i.id).sort());
  assert.equal(neighbours(order,items),0,'seed '+seed);
 }
 // Different seeds give different orders.
 assert.notDeepEqual(balancedOrder(items,{random:seeded(1)}),balancedOrder(items,{random:seeded(2)}));
});
test('3.30.4: one dominant artist is still spread as well as it can be, and albums alternate within an artist',()=>{
 const items=[...songs(['a'],8),...songs(['b'],4)],order=balancedOrder(items,{random:seeded(7)});
 assert.ok(neighbours(order,items)<=4);
 const a=order.filter(id=>id.startsWith('a')).map(id=>items.find(x=>x.id===id).album);
 assert.ok(a.slice(1).filter((x,i)=>x===a[i]).length<=1);
});
test('3.30.4: songs heard recently go to the back',()=>{
 const items=songs(['a','b','c'],3),recent=new Set(['ka0','kb1']),order=balancedOrder(items,{random:seeded(3),recent});
 assert.deepEqual(order.slice(-2).sort(),['a0','b1']);
});
test('3.30.4: front moves put the chosen songs first and keep the rest in order',()=>{
 const ids=['a','b','c','d','e'],moves=frontMoves(ids,['d','a']),work=ids.slice();
 for(const m of moves){const i=work.indexOf(m.id);work.splice(i,1);work.splice(i+m.shift,0,m.id);}
 assert.deepEqual(work,['d','a','b','c','e']);assert.deepEqual(moves,[{id:'d',shift:-3}]);
});

function service({index=4,buffer=4,upcoming=5}={}){
 const calls=[],items=Array.from({length:upcoming},(_,i)=>({queue_item_id:'q'+(index+1+i),media_item:{uri:'u'+i,artists:[{name:i%2?'A':'B'}],album:{name:'X'}}}));
 const s=Object.create(LiveMusicService.prototype);
 Object.assign(s,{queueId:'pi',playerId:'pi',players:[{player_id:'pi'}],queueIndex:index,queueBuffer:buffer,recentKeys:[],random:seeded(5),
  playback:{index:0,upcoming,queue:[{id:'q'+index,title:'Now'},...items.map(i=>({id:i.queue_item_id,title:i.queue_item_id}))]},
  refresh:async()=>{},transport:{command:async(c,a)=>{calls.push([c,a]);if(c==='player_queues/items')return items.slice(a.offset-index-1);return null;}}});
 return {s,calls};
}
test('3.30.4: moving a waiting song uses Music Assistant move_item, never the current or buffered song',async()=>{
 const {s,calls}=service();
 await s.arrangeQueue({type:'queue-move',id:'q7',shift:-1});
 assert.deepEqual(calls,[['player_queues/move_item',{queue_id:'pi',queue_item_id:'q7',pos_shift:-1}]]);
 await assert.rejects(s.arrangeQueue({type:'queue-move',id:'q5',shift:-1}),/already on its way|current/);
 await assert.rejects(s.arrangeQueue({type:'queue-move',id:'q9',shift:1}),/already last/);
 await assert.rejects(s.arrangeQueue({type:'queue-move',id:'q4',shift:1}),/current song/);
 await assert.rejects(s.arrangeQueue({type:'queue-move',id:'q6',shift:0}),/where the song goes/);await s.arrangeQueue({type:'queue-move',id:'q6',shift:3});assert.deepEqual(calls.at(-1),['player_queues/move_item',{queue_id:'pi',queue_item_id:'q6',pos_shift:3}]);await assert.rejects(s.arrangeQueue({type:'queue-move',id:'q6',shift:4}),/already last/);
 const b=service({buffer:5});await assert.rejects(b.s.arrangeQueue({type:'queue-move',id:'q6',shift:-1}),/on its way/);
});
test('3.30.4: the shuffle reads the waiting songs after the buffered one and only moves existing items',async()=>{
 const {s,calls}=service({buffer:5,upcoming:8});
 const result=await s.arrangeQueue({type:'queue-shuffle'});
 assert.deepEqual(calls[0],['player_queues/items',{queue_id:'pi',limit:500,offset:6}]);
 assert.ok(calls.slice(1).every(([c,a])=>c==='player_queues/move_item'&&a.queue_id==='pi'&&a.queue_item_id!=='q5'&&Number.isInteger(a.pos_shift)&&a.pos_shift<0));
 assert.equal(result.shuffled,7);assert.ok(shuffleWindow>=100);
 const one=service({upcoming:1});await assert.rejects(one.s.arrangeQueue({type:'queue-shuffle'}),/nothing to shuffle/);
});
test('3.30.4: the simulator moves and shuffles its own queue, the current song stays',()=>{
 const r=new Runtime();r.random=seeded(2);const before=r.playback.queue.map(t=>t.id),current=before[r.playback.index];
 const id=before[r.playback.index+2];r.dispatch({type:'queue-move',id,shift:-1});
 assert.equal(r.playback.queue[r.playback.index+1].id,id);
 assert.throws(()=>r.dispatch({type:'queue-move',id,shift:-1}),/cannot move/);
 r.dispatch({type:'queue-shuffle'});
 assert.equal(r.playback.queue[r.playback.index].id,current);assert.deepEqual([...r.playback.queue.map(t=>t.id)].sort(),[...before].sort());
});
