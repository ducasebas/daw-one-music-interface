import test from 'node:test';
import assert from 'node:assert/strict';
const box=(left,top,width,height)=>({left,top,width,height});
test('3.29.4: a mode change glides elements from their old box; the cover also scales, text only moves or fades',async()=>{
 const {layoutKeyframes}=await import('../src/layout-flip.js');
 assert.equal(layoutKeyframes(box(24,198,336,336),box(24,198,336,336),true),null);
 const cover=layoutKeyframes(box(24,198,336,336),box(24,216,300,300),true);
 assert.equal(cover[0].transform,'translate(18px,0px) scale(1.120,1.120)');assert.equal(cover[0].opacity,1);assert.deepEqual(cover[1],{transform:'none',opacity:1});
 const moved=layoutKeyframes(box(400,175,856,305),box(348,175,372,305));
 assert.match(moved[0].transform,/^translate\(\d+px,0px\)$/);assert.equal(moved[0].opacity,.4);
 const small=layoutKeyframes(box(400,175,856,305),box(400,160,856,320));
 assert.equal(small[0].transform,'translate(0px,8px)');assert.equal(small[0].opacity,1);
});
