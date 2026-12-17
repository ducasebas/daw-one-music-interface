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
/**
 * 3.29.10 (owner, 17 December 2026: "hoe maken we het swipen nog smoother?"). Four changes to the drag:
 * - the bar is moved once per frame (requestAnimationFrame), not on every touch report, so it stays in step with the
 *   screen on the Pi;
 * - no jump at the start: once the finger has moved past the tap slop, the bar starts from where it is instead of
 *   jumping the 14 px slop to catch up;
 * - a short, quick flick counts too: past `flickSpeed` the bar opens or closes even before the 44 px threshold;
 * - after release the bar finishes at the finger's speed: the slide's duration follows the speed and the distance
 *   left (200–700 ms), and the tabs take the same duration (the shell's --bar-slide), so it feels like one movement.
 */
export const flickSpeed=.45,releaseCurve='cubic-bezier(.2,.8,.2,1)';
/** How long the rest of the slide takes: this curve starts at four times its average speed, so matching the finger's
 * speed v (px/ms) over the remaining distance takes 4·d/v. Slow or no movement keeps the ordinary 700 ms. */
export function releaseMs(remaining,speed){const v=Math.abs(speed);if(!(remaining>0))return 200;if(!(v>0))return 700;return Math.round(Math.max(200,Math.min(700,4*remaining/v)));}
/** Speed in px/ms over the last 100 ms of samples ({t,y}). */
export function fingerSpeed(samples){const last=samples[samples.length-1];if(!last)return 0;const first=samples.find(p=>last.t-p.t<=100)||last;const dt=last.t-first.t;return dt>0?(last.y-first.y)/dt:0;}
/** Whether a released drag opens or closes the bar (pull and speed both measured toward showing it). */
export function releaseDecision({shown,pull,speed}){
 if(!shown)return pull>=dragThreshold&&speed>-.2||pull>=10&&speed>=flickSpeed;
 return -pull>=dragThreshold&&speed<.2||-pull>=10&&-speed>=flickSpeed;
}
let release=0;
export function edgeDrag(event,{edge,shown,bar,onTap,onShow,onHide,follow}){
 if(event.button>0)return;
 const el=typeof bar==='function'?bar():bar,id=event.pointerId,target=event.currentTarget;let start=event.clientY;
 if(!el)return;
 // The hidden places match the stylesheet: the menu bar 4 px above the top edge, the player bar 6 px below the bottom
 // (3.29.5), so a released drag continues from exactly where the finger left it.
 const height=el.getBoundingClientRect().height||1,hiddenOffset=edge==='bottom'?height+6:-(height+4);
 const towardShow=dy=>edge==='bottom'?-dy:dy;
 const shell=el.closest?.('main.music2'),animated=shell?.dataset.animations==='on'&&!matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let moved=false,dy=0,offset=shown?0:hiddenOffset,frame=0;const samples=[];
 release++;
 try{target?.setPointerCapture?.(id);}catch{}
 const place=()=>{
  frame=0;
  const pull=towardShow(dy);
  if(shown)offset=edge==='bottom'?Math.max(0,Math.min(height+6,dy)):Math.min(0,Math.max(-(height+4),dy));
  else offset=edge==='bottom'?Math.max(0,hiddenOffset-Math.max(0,pull)):Math.min(0,hiddenOffset+Math.max(0,pull));
  el.style.transition='none';el.style.transform=`translateY(${offset}px)`;
  // 3.29.9: the bar's tab moves in the same frame, by the same amount (owner: "de pijlen gaan niet met dezelfde
  // snelheid mee").
  follow?.(offset,height);
 };
 const move=e=>{
  if(e.pointerId!==id)return;
  const now=e.timeStamp||performance.now();samples.push({t:now,y:e.clientY});while(samples.length>2&&now-samples[0].t>150)samples.shift();
  dy=e.clientY-start;
  if(!moved&&Math.abs(dy)>tapSlop){moved=true;el.dataset.dragging='';start+=Math.sign(dy)*tapSlop;dy=e.clientY-start;}
  if(moved&&!frame)frame=requestAnimationFrame(place);
 };
 const end=e=>{
  if(e.pointerId!==id)return;
  window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);
  try{target?.releasePointerCapture?.(id);}catch{}
  if(frame){cancelAnimationFrame(frame);frame=0;}
  if(e.type==='pointerup')swallowNextClick();
  if(!moved){el.style.transition='';el.style.transform='';delete el.dataset.dragging;follow?.(null,height);return onTap?.();}
  const pull=towardShow(dy),speed=towardShow(fingerSpeed(samples));
  const open=e.type==='pointerup'&&releaseDecision({shown,pull,speed})?!shown:shown;
  // Hand the bar back to the stylesheet; it finishes the slide from where the finger left it, at the finger's speed.
  const remaining=Math.abs((open?0:hiddenOffset)-offset),ms=releaseMs(remaining,Math.sign(speed)===(open?1:-1)?speed:0),mine=++release;
  if(animated){shell.style.setProperty('--bar-slide',`${ms}ms ${releaseCurve}`);el.style.transition=`transform ${ms}ms ${releaseCurve}`;}
  else el.style.transition='';
  el.style.transform='';delete el.dataset.dragging;follow?.(null,height);
  if(open!==shown)(open?onShow:onHide)?.();
  setTimeout(()=>{if(mine!==release)return;el.style.transition='';shell?.style.removeProperty('--bar-slide');},ms+60);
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
