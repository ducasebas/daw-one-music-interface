import test from 'node:test';
import assert from 'node:assert/strict';
import {browseContext,createBrowseMemory} from '../src/browse-memory.js';
import {readSearchHistory,rememberSearch} from '../src/search-history.js';
test('returning to the same album list restores its position without sharing filters, pages or views',()=>{
 const m=createBrowseMemory(),base={view:'library',kind:'albums',q:'',offset:0,source:'all'};
 const key=browseContext(base);m.remember(key,640);
 assert.equal(m.get(browseContext({...base,parent:{id:'album'}})),0);assert.equal(m.get(browseContext(base)),640);
 for(const patch of [{view:'discover'},{source:'local'},{offset:12},{favorite:true},{kind:'tracks'},{q:'Other'},{searchType:'tracks'}])assert.equal(m.get(browseContext({...base,...patch})),0);
});
test('scroll memory stays bounded and refuses invalid positions',()=>{
 const m=createBrowseMemory(2);m.remember('a',12);m.remember('b',22);m.remember('a',34);m.remember('c',44);
 assert.equal(m.size,2);assert.equal(m.get('a'),34);assert.equal(m.get('b'),0);
 for(const top of [-1,NaN,Infinity,'15'])m.remember('a',top);assert.equal(m.get('a'),34);
});
test('recent searches keep five deliberate queries, newest first, without case duplicates',()=>{
 let h=[];for(const q of ['Tycho','Radiohead','Massive Attack','Air','Portishead','Bon Iver'])h=rememberSearch(h,q);
 assert.deepEqual(h,['Bon Iver','Portishead','Air','Massive Attack','Radiohead']);
 h=rememberSearch(h,'  RADIOHEAD  ');assert.deepEqual(h,['RADIOHEAD','Bon Iver','Portishead','Air','Massive Attack']);
 assert.equal(rememberSearch(h,'a'),h);assert.equal(rememberSearch(h,'x'.repeat(121)),h);
});
test('corrupt, oversized and non-string search history cannot enter the keyboard',()=>{
 for(const raw of ['{','null','{}','x'.repeat(5000)])assert.deepEqual(readSearchHistory(raw),[]);
 assert.deepEqual(readSearchHistory(JSON.stringify([null,{},'ab','Air','air','  Bon   Iver  ','Bad\u0000query'])),['Air','Bon Iver']);
});
