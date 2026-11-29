/**
 * Visual feedback for every button (GUI 3.17.4). On the touchscreen a quick tap lasts only a few tens of
 * milliseconds, so CSS :active alone is often invisible. A pressed control gets data-pressed for at least
 * MIN_VISIBLE ms; a finger that moves to scroll or drag cancels it, so swiping a list does not light it up.
 */
export const PRESSABLE='button,[role="button"],[role="tab"],[role="switch"],[role="menuitem"],[role="option"],[role="link"],a[href],summary';
export const MIN_VISIBLE=160;
const MOVE_CANCEL=10;

export function pressTarget(target){
 const el=target?.closest?.(PRESSABLE);
 if(!el||el.closest('[data-no-press]'))return null;
 if(el.disabled||el.getAttribute('aria-disabled')==='true')return null;
 return el;
}

export function installPressFeedback(root=document,{now=()=>performance.now(),later=(fn,ms)=>setTimeout(fn,ms)}={}){
 let active=null;
 const release=(cancelled=false)=>{
  if(!active)return;const {el,since}=active;active=null;
  const wait=cancelled?0:Math.max(0,MIN_VISIBLE-(now()-since));
  const clear=()=>{if(active?.el!==el)el.removeAttribute('data-pressed');};
  if(wait)later(clear,wait);else clear();
 };
 const down=e=>{
  if(e.button!==undefined&&e.button!==0)return;
  release(true);const el=pressTarget(e.target);if(!el)return;
  active={el,since:now(),x:e.clientX,y:e.clientY,pointer:e.pointerId};el.setAttribute('data-pressed','true');
 };
 const move=e=>{if(active&&e.pointerId===active.pointer&&Math.hypot(e.clientX-active.x,e.clientY-active.y)>MOVE_CANCEL)release(true);};
 const up=e=>{if(active&&(e.pointerId===undefined||e.pointerId===active.pointer))release(false);};
 const cancel=()=>release(true);
 const key=e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){const el=pressTarget(e.target);if(el){el.setAttribute('data-pressed','true');active={el,since:now(),pointer:'key'};}}};
 const keyUp=e=>{if(active?.pointer==='key'&&(e.key==='Enter'||e.key===' '))release(false);};
 const options={capture:true,passive:true};
 root.addEventListener('pointerdown',down,options);root.addEventListener('pointermove',move,options);
 root.addEventListener('pointerup',up,options);root.addEventListener('pointercancel',cancel,options);
 root.addEventListener('keydown',key,options);root.addEventListener('keyup',keyUp,options);
 globalThis.window?.addEventListener('blur',cancel);
 return ()=>{for(const [t,f] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',cancel],['keydown',key],['keyup',keyUp]])root.removeEventListener(t,f,options);globalThis.window?.removeEventListener('blur',cancel);};
}
