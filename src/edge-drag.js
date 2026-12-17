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
export function edgeDrag(event,{edge,shown,bar,onTap,onShow,onHide,follow}){
 if(event.button>0)return;
 const el=typeof bar==='function'?bar():bar,start=event.clientY,id=event.pointerId,target=event.currentTarget;
 if(!el)return;
 // The hidden places match the stylesheet: the menu bar 4 px above the top edge, the player bar 6 px below the bottom
 // (3.29.5), so a released drag continues from exactly where the finger left it.
 const height=el.getBoundingClientRect().height||1,hiddenOffset=edge==='bottom'?height+6:-(height+4);
 const towardShow=dy=>edge==='bottom'?-dy:dy;
 let moved=false,dy=0;
 try{target?.setPointerCapture?.(id);}catch{}
 const place=()=>{
  const pull=towardShow(dy);
  let offset;
  if(shown)offset=edge==='bottom'?Math.max(0,Math.min(height+6,dy)):Math.min(0,Math.max(-(height+4),dy));
  else offset=edge==='bottom'?Math.max(0,hiddenOffset-Math.max(0,pull)):Math.min(0,hiddenOffset+Math.max(0,pull));
  el.style.transition='none';el.style.transform=`translateY(${offset}px)`;
  // 3.29.9: the bar's tab moves in the same frame, by the same amount (owner: "de pijlen gaan niet met dezelfde
  // snelheid mee").
  follow?.(offset,height);
 };
 const move=e=>{if(e.pointerId!==id)return;dy=e.clientY-start;if(!moved&&Math.abs(dy)>tapSlop){moved=true;el.dataset.dragging='';}if(moved)place();};
 const end=e=>{
  if(e.pointerId!==id)return;
  window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);
  try{target?.releasePointerCapture?.(id);}catch{}
  // Hand the bar back to the stylesheet; its own transition carries it to the chosen state.
  el.style.transition='';el.style.transform='';delete el.dataset.dragging;follow?.(null,height);
  if(e.type==='pointerup')swallowNextClick();
  if(!moved)return onTap?.();
  const pull=towardShow(dy);
  if(!shown&&pull>=dragThreshold)onShow?.();
  else if(shown&&-pull>=dragThreshold)onHide?.();
 };
 window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
}
/**
 * 3.29.9 (owner, 17 December 2026): "het swipen van header en footer is te precies, gebruik 1/3e van boven en beneden
 * respectievelijk om te swipen." A touch anywhere in the top third (menu bar) or bottom third (player bar) of Now
 * Playing can become a swipe. Nothing is taken from the touch until it clearly moves vertically, in the direction that
 * changes the bar (down to open the menu bar, up to close it; up to open the player bar, down to close it). A tap, or a
 * sideways swipe, keeps its ordinary meaning.
 */
export function zoneSwipe(event,options){
 if(event.button>0||event.isPrimary===false)return;
 const {edge,shown}=options,x=event.clientX,y=event.clientY,id=event.pointerId;
 const want=(edge==='top')===!shown?1:-1;
 const stop=()=>{removeEventListener('pointermove',probe,true);removeEventListener('pointerup',stop,true);removeEventListener('pointercancel',stop,true);};
 const probe=e=>{
  if(e.pointerId!==id)return;
  const dx=e.clientX-x,dy=e.clientY-y;
  if(Math.hypot(dx,dy)<tapSlop)return;
  stop();
  if(Math.abs(dy)<Math.abs(dx)*1.2||Math.sign(dy)!==want)return;
  // Hand over to the ordinary bar drag, which starts from where the finger first touched.
  edgeDrag({button:0,clientY:y,pointerId:id,currentTarget:null},{...options,onTap:undefined});
  dragMove(e);
 };
 addEventListener('pointermove',probe,true);addEventListener('pointerup',stop,true);addEventListener('pointercancel',stop,true);
}
/** Replays the move that started a zone swipe, so the bar jumps straight to the finger. */
function dragMove(e){dispatchEvent(new PointerEvent('pointermove',{pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY,isPrimary:true,bubbles:true}));}
/** Where a zone swipe may start: not on a bar, a pull, a slider or field, or in a dialog. */
const zoneBlockers='.m2-header,.m2-player,.m2-edge-pull,.m2-footer-pull,.m2-header-catch,.m2-settings-return,dialog,[role=dialog],.touch-volume-popup,.touch-volume,input,select,textarea,[role=slider],.seek-control,.local-control';
export function zoneEdge(event,height=innerHeight){
 if(event.target?.closest?.(zoneBlockers))return null;
 if(event.clientY<height/3)return 'top';
 if(event.clientY>height*2/3)return 'bottom';
 return null;
}
