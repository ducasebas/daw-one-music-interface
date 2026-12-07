/**
 * 3.28.7 (owner, 7 December 2026): "Onderaan tikken brengt de footer niet terug, alleen op de pijl. Maak het ook
 * sleepbaar boven en onder." A tap on a touch panel often moves a few pixels, which cancels a click; this handles the
 * gesture from pointerdown instead. A short touch counts as a tap; a drag follows the finger and, once past a threshold,
 * shows or hides the bar. The bar itself is moved with an inline transform only while the finger is down.
 *
 * edge: 'top' (menu bar) or 'bottom' (player bar). shown: the bar's current state.
 * onTap(): what a tap does (or nothing). onShow()/onHide(): called when a drag passes the threshold.
 */
export const tapSlop=14,dragThreshold=44;
const interactive='button,a,input,select,textarea,label,[role=slider],[role=button],.touch-volume';
/** True when the pointer starts on something that has its own touch meaning (a button, a slider...). */
export function startsOnControl(event){return !!event.target?.closest?.(interactive);}
/**
 * After a handled gesture the bar has moved, so the click the browser sends after a touch can land on whatever now sits
 * under the finger (for example a menu button). Swallow that one click.
 */
function swallowNextClick(){
 const stop=e=>{e.preventDefault();e.stopPropagation();done();};
 const done=()=>{window.removeEventListener('click',stop,true);clearTimeout(timer);};
 const timer=setTimeout(done,500);
 window.addEventListener('click',stop,true);
}
export function edgeDrag(event,{edge,shown,bar,onTap,onShow,onHide}){
 if(event.button>0)return;
 const el=typeof bar==='function'?bar():bar,start=event.clientY,id=event.pointerId,target=event.currentTarget;
 if(!el)return;
 const height=el.getBoundingClientRect().height||1,hiddenOffset=edge==='bottom'?height+48:-(height+4);
 const towardShow=dy=>edge==='bottom'?-dy:dy;
 let moved=false,dy=0;
 try{target?.setPointerCapture?.(id);}catch{}
 const place=()=>{
  const pull=towardShow(dy);
  let offset;
  if(shown)offset=edge==='bottom'?Math.max(0,Math.min(height+48,dy)):Math.min(0,Math.max(-(height+4),dy));
  else offset=edge==='bottom'?Math.max(0,hiddenOffset-Math.max(0,pull)):Math.min(0,hiddenOffset+Math.max(0,pull));
  el.style.transition='none';el.style.transform=`translateY(${offset}px)`;
 };
 const move=e=>{if(e.pointerId!==id)return;dy=e.clientY-start;if(!moved&&Math.abs(dy)>tapSlop){moved=true;el.dataset.dragging='';}if(moved)place();};
 const end=e=>{
  if(e.pointerId!==id)return;
  window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);
  try{target?.releasePointerCapture?.(id);}catch{}
  // Hand the bar back to the stylesheet; its own transition carries it to the chosen state.
  el.style.transition='';el.style.transform='';delete el.dataset.dragging;
  if(e.type==='pointerup')swallowNextClick();
  if(!moved)return onTap?.();
  const pull=towardShow(dy);
  if(!shown&&pull>=dragThreshold)onShow?.();
  else if(shown&&-pull>=dragThreshold)onHide?.();
 };
 window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
}
