import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
// 3.30.12 (owner, 2 January 2027): keyboard and unlock stuttered on the Pi.
test('the smooth profile drops the live blurs behind the keyboard and every dialog',()=>{
 const css=read('src/smooth-3-30-12.css');
 assert.match(css,/\[data-performance="smooth"\] dialog\.hub-confirm\.tk\{[^}]*backdrop-filter:none/);
 assert.match(css,/\[data-performance="smooth"\] dialog::backdrop\{[^}]*backdrop-filter:none!important/);
 assert.match(read('src/main.jsx'),/import '\.\/smooth-3-30-12\.css';\s*$/m);
 assert.equal(read('shared/profile.js').includes("'smooth'"),true);
});
test('keyboard and unlock keep typing local so a key press does not re-render the page',()=>{
 const kb=read('src/TouchKeyboard.jsx');
 assert.match(kb,/startTransition/);assert.match(kb,/const value=draft;/);
 const unlock=read('src/UnlockPanel.jsx');
 assert.match(unlock,/const \[pin,setPin\]=useState\(''\)/);assert.match(unlock,/onUnlock\(pin\)/);
});
