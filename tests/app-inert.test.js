import test from 'node:test';
import assert from 'node:assert/strict';
import {holdAppInput} from '../src/app-inert.js';
for(const first of [0,1])test(`overlapping preparation/shutdown input guards release in order ${first} without unlocking early`,()=>{
 const root={inert:false},release=[holdAppInput(root),holdAppInput(root)];assert.equal(root.inert,true);
 release[first]();assert.equal(root.inert,true);release[1-first]();assert.equal(root.inert,false);
});
test('a pre-existing input lock survives both temporary guards',()=>{
 const root={inert:true},one=holdAppInput(root),two=holdAppInput(root);one();two();assert.equal(root.inert,true);
});
test('effect cleanup is idempotent and a later independent guard gets a fresh baseline',()=>{
 const root={inert:false},one=holdAppInput(root),two=holdAppInput(root);one();one();assert.equal(root.inert,true);two();assert.equal(root.inert,false);const next=holdAppInput(root);assert.equal(root.inert,true);next();assert.equal(root.inert,false);
});
test('an absent application root needs no lock or special cleanup',()=>{holdAppInput(null)();});
