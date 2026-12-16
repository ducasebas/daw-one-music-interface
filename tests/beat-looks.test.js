import test from 'node:test';
import assert from 'node:assert/strict';
import {BarCounter} from '../shared/beat-bar.js';
import {coverPalette} from '../shared/cover-palette.js';
import {settings as normalizePreferences} from '../shared/settings.js';
test('3.29.6: the bar counter finds beat one from the bass accent and counts phrases of eight bars',()=>{
 const bars=new BarCounter(),seen=[];
 // Grid indexes start at 7; the accented (loud bass) beat is every index with index%4===2.
 for(let i=7;i<7+4*20;i++)seen.push({i,...bars.beat(i,i%4===2?.9:.3)});
 const late=seen.slice(12);assert.ok(late.every(s=>s.meter===4));
 for(const s of late)assert.equal(s.count===1,s.i%4===2,`index ${s.i} count ${s.count}`);
 assert.ok(late.every(s=>s.settled));
 const phrases=seen.filter(s=>s.phrase).map(s=>s.bar);
 assert.ok(phrases.length>=2);assert.ok(phrases.every(b=>b%8===0));
 assert.equal(bars.beat(Number.NaN,1),null);
});
test('3.29.7: a waltz is counted in three, not forced into four',()=>{
 const bars=new BarCounter(),seen=[];
 for(let i=5;i<5+3*24;i++)seen.push({i,...bars.beat(i,i%3===1?.9:.3)});
 const late=seen.slice(18);
 assert.ok(late.every(s=>s.settled&&s.meter===3),JSON.stringify(late.slice(0,4)));
 for(const s of late)assert.equal(s.count===1,s.i%3===1,`index ${s.i} count ${s.count}`);
 assert.ok(late.every(s=>s.count>=1&&s.count<=3));
});
test('3.29.7: an even kick on every beat has no beat one, so nothing is emphasised',()=>{
 const bars=new BarCounter();let last;for(let i=0;i<48;i++)last=bars.beat(i,.8);
 assert.equal(last.settled,false);assert.equal(last.count,null);assert.equal(last.meter,null);assert.equal(last.downbeat,false);
});
test('3.29.7: a song that changes from four to three follows the new bar length',()=>{
 const bars=new BarCounter();let i=0,last;
 for(;i<64;i++)bars.beat(i,i%4===0?.9:.3);
 for(const end=i+3*40;i<end;i++)last=bars.beat(i,i%3===0?.9:.3);
 assert.equal(last.meter,3);
});
test('3.29.6: a jump back in the grid (seek or new track) starts counting again',()=>{
 const bars=new BarCounter();for(let i=0;i<16;i++)bars.beat(i,i%4===0?1:.2);
 const after=bars.beat(3,.2);assert.equal(after.settled,false);assert.equal(after.bar,0);
});
test('3.29.6: the cover palette takes two vivid, different colours and skips dull covers',()=>{
 const px=(...colours)=>Uint8ClampedArray.from(colours.flatMap(c=>[...c,255]));
 const vivid=coverPalette(px([220,40,60],[220,40,60],[30,90,220],[20,20,20],[240,240,240]));
 const hues=[vivid.lead,vivid.second].map(c=>Number(c.match(/^hsl\((\d+)/)[1])).sort((a,b)=>a-b);assert.ok(hues[0]>=215&&hues[0]<=225,String(hues));assert.ok(hues[1]>=345&&hues[1]<=359,String(hues));
 assert.equal(coverPalette(px([120,120,120],[30,30,30],[250,250,250])),null);
 assert.equal(coverPalette(new Uint8ClampedArray(0)),null);
 const one=coverPalette(px([40,200,90]));assert.ok(one.second&&one.second!==one.lead);
});
test('3.29.7: beat looks are on by default and can be switched off; the removed light organ falls back to off',()=>{
 const base=normalizePreferences({});assert.equal(base.beatPulse,true);assert.equal(base.beatCount,true);assert.equal(base.beatGlow,true);
 const off=normalizePreferences({beatPulse:false,beatCount:false,beatGlow:false,visualizer:'organ'});
 assert.deepEqual([off.beatPulse,off.beatCount,off.beatGlow,off.visualizer],[false,false,false,'off']);
 assert.equal(normalizePreferences({visualizer:'disco'}).visualizer,'off');
});
