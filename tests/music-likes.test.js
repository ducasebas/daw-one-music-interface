import test from 'node:test';
import assert from 'node:assert/strict';
import {musicLikeState,installMusicLikes} from '../server/music-likes.js';

const key='a'.repeat(64),target={playerId:'room',revision:'b'.repeat(64)};
function fixture(){
 const commands=[],music={status:'connected',playerId:'room',config:{controlEnabled:true},
  players:[{player_id:'room',extra_attributes:{music_synergy_like:{available:true,key,state:'ready',title:'Song',artist:'Artist'}}}],
  transport:{command:async(c,a)=>{commands.push([c,a]);return {accepted:true,state:'pending'};}}};
 let route;installMusicLikes({post:(path,handler)=>{assert.equal(path,'/api/music/like');route=handler;}},
  {music,security:{requireAdmin:q=>{if(q.locked)throw Object.assign(Error('Unlock first'),{status:423});}},
   validDeviceRequest:q=>!q.invalid,assertAvailable:()=>{},
   requireTarget:t=>{if(JSON.stringify(t)!==JSON.stringify(target))throw Error('Room changed');},rooms:()=>({})});
 async function request(body={key,target},extra={}){const r={code:200,set(){return this;},status(c){this.code=c;return this;},json(v){this.value=v;return this;}};await route({body,...extra},r);return r;}
 return {music,commands,request};
}
test('one existing state feed exposes bounded like status without account secrets',()=>{
 const {music}=fixture();const raw=music.players[0].extra_attributes.music_synergy_like;
 raw.accounts=[{domain:'spotify',state:'saved',instance_id:'private',token:'secret'}];
 const result=musicLikeState(music);assert.equal(result.key,key);assert.deepEqual(result.accounts,[{domain:'spotify',state:'saved'}]);
 assert.doesNotMatch(JSON.stringify(result),/secret|private/);
 assert.equal(musicLikeState({players:[],playerId:'other'}),null);
});
test('like calls only native library extension, never transport, grouping or gain',async()=>{
 const {request,commands}=fixture();const r=await request();assert.equal(r.code,200);assert.equal(r.value.state,'pending');
 assert.deepEqual(commands,[['music_synergy/like_current',{player_id:'room',expected_key:key}]]);
});
test('stale song, room, malformed body, lock and invalid client cannot write',async()=>{
 for(const [body,extra] of [[{key:'c'.repeat(64),target},{}],[{key,target:{}},{}],[{key:[key],target},{}],
  [{key,target,enabled:false},{}],[{key,target},{locked:true}],[{key,target},{invalid:true}]]){
  const {request,commands}=fixture();assert.ok((await request(body,extra)).code>=400);assert.equal(commands.length,0);
 }
});
test('offline and read-only MA never accept a like',async()=>{
 for(const edit of [m=>m.status='disconnected',m=>m.config.controlEnabled=false]){
  const {music,request,commands}=fixture();edit(music);assert.equal((await request()).code,409);assert.equal(commands.length,0);
 }
});
test('unknown native extension and rejected writes never report saved',async()=>{
 const {music,request}=fixture();music.transport.command=async()=>{throw Error('Music Assistant command rejected (1) secret');};
 let r=await request();assert.equal(r.code,409);assert.doesNotMatch(r.value.error,/secret/);
 music.transport.command=async()=>({accepted:false,state:'track_changed'});r=await request();assert.equal(r.code,409);
});
test('missing source metadata is not replaced with the old displayed queue',async()=>{
 const {music,request,commands}=fixture();music.players[0].extra_attributes.music_synergy_like={available:false,key:null,state:'no_track'};
 assert.equal((await request()).code,409);assert.equal(commands.length,0);
});
