import test from 'node:test';
import assert from 'node:assert/strict';
import {startSkipHold,observeSkip,skipHoldMs,changeHold} from '../shared/skip-hold.js';
const a={id:'a',title:'Old'},b={id:'b',title:'New'},c={id:'c',title:'Later'};
test('skipping keeps the old track with loading until a different track arrives',()=>{
 let h=startSkipHold(a,0),r=observeSkip(h,a,100);assert.equal(r.display,a);assert.equal(r.loading,true);
 r=observeSkip(r.hold,b,900);assert.equal(r.display,b);assert.equal(r.loading,false);
});
test('a stale report of the old track after the new one does not flash back; later tracks are accepted',()=>{
 let r=observeSkip(startSkipHold(a,0),b,500);r=observeSkip(r.hold,a,800);assert.equal(r.display,b);assert.equal(r.loading,false);
 r=observeSkip(r.hold,c,1200);assert.equal(r.display,c);
 r=observeSkip(r.hold,a,8000);assert.equal(r.display,a);assert.equal(r.hold,null);
});
test('without a new track the hold ends after the timeout and shows the live state again',()=>{
 let r=observeSkip(startSkipHold(a,0),a,skipHoldMs+1);assert.equal(r.hold,null);assert.equal(r.display,a);assert.equal(r.loading,false);
 assert.deepEqual(observeSkip(null,b,0),{hold:null,display:b,loading:false});assert.equal(startSkipHold(null,0),null);
});
test('3.28.4: a stale old track with other album or artwork fields still does not flash back within six seconds',()=>{
 const old={id:'a',title:'Old',artist:'X',album:'LP'},staleA={id:'a',title:'Old',artist:'X',album:''},staleB={title:'Old',artist:'X'};
 let r=observeSkip(startSkipHold(old,0),b,500);
 r=observeSkip(r.hold,staleA,3000);assert.equal(r.display,b);
 r=observeSkip(r.hold,staleB,6000);assert.equal(r.display,b);
 r=observeSkip(r.hold,staleB,7000);assert.equal(r.display,staleB,'after the settle time the live state wins');
});
test('3.28.4: a track change from the remote, a button or Music Assistant gets the same guard',()=>{
 assert.equal(changeHold(null,b,0),null);assert.equal(changeHold(a,a,0),null);assert.equal(changeHold(a,{...a,album:'other'},0),null);
 let r=observeSkip(changeHold(a,b,0),b,10);assert.equal(r.display,b);
 r=observeSkip(r.hold,a,2000);assert.equal(r.display,b,'the stale previous track is ignored');
 r=observeSkip(r.hold,c,2500);assert.equal(r.display,c,'a genuinely new track is shown at once');
});
