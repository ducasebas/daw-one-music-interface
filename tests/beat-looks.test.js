import test from 'node:test';
import assert from 'node:assert/strict';
import {BarCounter} from '../shared/beat-bar.js';
import {coverPalette} from '../shared/cover-palette.js';
import {settings as normalizePreferences} from '../shared/settings.js';
test('3.29.6: the bar counter finds beat one from the bass accent and counts phrases of eight bars',()=>{
 const bars=new BarCounter(),seen=[];
 // Grid indexes start at 7; the accented (loud bass) beat is every index with index%4===2.
 for(let i=7;i<7+4*20;i++)seen.push({i,...bars.beat(i,i%4===2?.9:.3)});
 const late=seen.slice(12);
 for(const s of late)assert.equal(s.count===1,s.i%4===2,`index ${s.i} count ${s.count}`);
 assert.ok(late.every(s=>s.settled));
 const phrases=seen.filter(s=>s.phrase).map(s=>s.bar);
 assert.ok(phrases.length>=2);assert.ok(phrases.every(b=>b%8===0));
 assert.equal(bars.beat(Number.NaN,1),null);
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
test('3.29.6: beat looks are on by default, can be switched off, and the light organ is a visualizer choice',()=>{
 const base=normalizePreferences({});assert.equal(base.beatPulse,true);assert.equal(base.beatCount,true);assert.equal(base.beatGlow,true);
 const off=normalizePreferences({beatPulse:false,beatCount:false,beatGlow:false,visualizer:'organ'});
 assert.deepEqual([off.beatPulse,off.beatCount,off.beatGlow,off.visualizer],[false,false,false,'organ']);
 assert.equal(normalizePreferences({visualizer:'disco'}).visualizer,'off');
});
