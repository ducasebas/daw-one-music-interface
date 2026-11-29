import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installPressFeedback,pressTarget,MIN_VISIBLE} from '../src/press-feedback.js';

function element({disabled=false,ariaDisabled=null,noPress=false}={}){
 const attrs=new Map();if(ariaDisabled)attrs.set('aria-disabled',ariaDisabled);
 const el={disabled,attrs,getAttribute:n=>attrs.get(n)??null,setAttribute:(n,v)=>attrs.set(n,v),removeAttribute:n=>attrs.delete(n),
  closest:sel=>sel==='[data-no-press]'?(noPress?el:null):el};
 return el;
}
function harness(){
 const handlers={},timers=[];let clock=0;
 const root={addEventListener:(t,f)=>{handlers[t]=f;},removeEventListener:()=>{}};
 const stop=installPressFeedback(root,{now:()=>clock,later:(fn,ms)=>timers.push({fn,at:clock+ms})});
 const advance=ms=>{clock+=ms;for(const t of timers.splice(0))if(t.at<=clock)t.fn();else timers.push(t);};
 const fire=(type,e)=>handlers[type]({button:0,pointerId:1,clientX:0,clientY:0,...e});
 return {fire,advance,stop};
}
test('a quick tap stays visible for the minimum time, then clears',()=>{
 const h=harness(),el=element();
 h.fire('pointerdown',{target:el});assert.equal(el.getAttribute('data-pressed'),'true');
 h.advance(30);h.fire('pointerup',{});assert.equal(el.getAttribute('data-pressed'),'true','still shown right after a 30 ms tap');
 h.advance(MIN_VISIBLE-30);assert.equal(el.getAttribute('data-pressed'),null);
});
test('a long press clears at once on release',()=>{
 const h=harness(),el=element();h.fire('pointerdown',{target:el});h.advance(400);h.fire('pointerup',{});assert.equal(el.getAttribute('data-pressed'),null);
});
test('scrolling or dragging cancels the feedback',()=>{
 const h=harness(),el=element();h.fire('pointerdown',{target:el});h.fire('pointermove',{clientX:0,clientY:24});assert.equal(el.getAttribute('data-pressed'),null);
 const other=element();h.fire('pointerdown',{target:other});h.fire('pointercancel',{});assert.equal(other.getAttribute('data-pressed'),null);
});
test('disabled controls, opted-out areas and non-primary buttons get no feedback',()=>{
 assert.equal(pressTarget(element({disabled:true})),null);assert.equal(pressTarget(element({ariaDisabled:'true'})),null);assert.equal(pressTarget(element({noPress:true})),null);
 const h=harness(),el=element();h.fire('pointerdown',{target:el,button:2});assert.equal(el.getAttribute('data-pressed'),null);
});
test('the wall interface and the phone remote both install it, and old per-button shrink rules are gone',()=>{
 for(const f of ['src/main.jsx','src/remote-main.jsx']){const t=readFileSync(f,'utf8');assert.match(t,/press-feedback\.css/);assert.match(t,/installPressFeedback\(\);/);}
 for(const f of ['src/music-shell.css','src/flow.css','src/polish.css','src/remote.css'])assert.doesNotMatch(readFileSync(f,'utf8'),/:active[^{]*\{[^}]*transform:\s*scale/);
});
