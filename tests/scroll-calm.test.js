import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installScrollCalm,QUIET_MS} from '../src/scroll-calm.js';
test('scrolling marks the page until it has been quiet, then clears; uninstall cleans up',()=>{
 const attrs=new Map(),handlers={},timers=new Map();let id=0;
 const target={setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
 const root={addEventListener:(t,f,o)=>{handlers[t]=f;assert.equal(o.passive,true,'never blocks scrolling');},removeEventListener:t=>delete handlers[t]};
 const stop=installScrollCalm(root,{target,later:(fn,ms)=>{assert.equal(ms,QUIET_MS);timers.set(++id,fn);return id;},cancel:i=>timers.delete(i)});
 handlers.scroll();handlers.scroll();assert.equal(attrs.get('data-scrolling'),'true');assert.equal(timers.size,1,'one pending timer');
 [...timers.values()][0]();assert.equal(attrs.has('data-scrolling'),false);
 handlers.scroll();stop();assert.equal(attrs.has('data-scrolling'),false);assert.equal(handlers.scroll,undefined);
});
test('the wall interface installs it and pauses only animations, never content',()=>{
 assert.match(readFileSync('src/main.jsx','utf8'),/installScrollCalm\(\);/);
 const css=readFileSync('src/scroll-calm.css','utf8');assert.match(css,/animation-play-state:paused/);assert.doesNotMatch(css,/display:none|visibility:hidden/);
});
