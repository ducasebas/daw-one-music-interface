import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';

/**
 * 3.30.5 (owner, 29 December 2026: "liever een drietal horizontale - ingedrukt houden en slepen"): reorder the queue by
 * holding the grip (three lines) and dragging. Shared by the wall and the phone remote.
 *
 * The lifted row follows the finger with a transform; the rows it passes slide aside. Nothing re-renders per frame. On
 * release the new order shows at once (optimistic) and `onMove(id, shift)` asks Music Assistant for the same move; when
 * the queue arrives from the player, its order wins again.
 */
const liftMs=180,startPx=6,edge=72,holdMs=450,holdSlop=10;
const eatClick=e=>{e.preventDefault();e.stopPropagation();};
function scroller(node){
 for(let n=node?.parentElement;n;n=n.parentElement){const s=getComputedStyle(n);if(/(auto|scroll)/.test(s.overflowY)&&n.scrollHeight>n.clientHeight+1)return n;}
 return document.scrollingElement||document.documentElement;
}
export function useQueueDrag({items,listRef,onMove,firstMovable=0,disabled=false}){
 const [override,setOverride]=useState(null),drag=useRef(null),settle=useRef(false);
 const key=items.map(i=>i.id).join('\n');
 // The player's own order wins as soon as it changes.
 useEffect(()=>{setOverride(null);},[key]);
 useEffect(()=>{if(!override)return;const t=setTimeout(()=>setOverride(null),3500);return()=>clearTimeout(t);},[override]);
 const ordered=override&&override.length===items.length?override.map(id=>items.find(i=>i.id===id)).filter(Boolean):items;
 // After the optimistic order is painted, the temporary transforms go without an animation.
 useLayoutEffect(()=>{if(!settle.current)return;settle.current=false;for(const row of listRef.current?.querySelectorAll('[data-queue-row]')||[]){row.style.transition='none';row.style.transform='';row.removeAttribute('data-dragging');row.removeAttribute('data-shifted');void row.offsetHeight;row.style.transition='';}});
 const clear=useCallback((animate)=>{
  for(const row of listRef.current?.querySelectorAll('[data-queue-row]')||[]){if(!animate)row.style.transition='none';row.style.transform='';row.removeAttribute('data-dragging');row.removeAttribute('data-shifted');if(!animate){void row.offsetHeight;row.style.transition='';}}
 },[listRef]);
 const stop=(e,cancel)=>{
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;drag.current=null;
  clearTimeout(d.timer);cancelAnimationFrame(d.frame);
  try{d.grip.releasePointerCapture(d.pointer);}catch{}
  // After a long-press drag the row's own tap (play) must not fire.
  if(d.lifted&&d.hold){document.addEventListener('click',eatClick,{capture:true,once:true});setTimeout(()=>document.removeEventListener('click',eatClick,{capture:true}),400);}
  document.documentElement.removeAttribute('data-queue-dragging');
  if(!d.lifted||cancel||d.target===d.index){clear(true);return;}
  // 3.30.6: the queue can change under the finger (a song ends, the player sends news); the song is found again by
  // its id, and the drop place is kept within the list as it is now.
  const ids=ordered.map(i=>i.id),from=d.id?ids.indexOf(d.id):d.index;
  if(from<d.min||from<0){clear(false);return;}
  const to=Math.max(d.min,Math.min(ids.length-1,from+(d.target-d.index)));
  if(to===from){clear(true);return;}
  const [id]=ids.splice(from,1);ids.splice(to,0,id);
  // The new order shows at once only when every row has an id; otherwise the player's next queue shows it.
  if(ids.every(Boolean)){settle.current=true;setOverride(ids);}else clear(false);
  Promise.resolve(onMove(id,to-from)).then(ok=>{if(ok===false)setOverride(null);},()=>setOverride(null));
 };
 const update=()=>{
  const d=drag.current;if(!d?.lifted)return;
  const scrolled=d.scroll.scrollTop-d.scrollStart,dy=d.y-d.startY+scrolled;
  d.row.style.transform=`translateY(${dy}px)`;
  const center=d.centers[d.index]+dy;
  let target=d.index;
  for(let k=d.index+1;k<d.centers.length;k++)if(center>d.centers[k])target=k;
  for(let k=d.index-1;k>=d.min;k--)if(center<d.centers[k])target=k;
  target=Math.max(d.min,Math.min(d.centers.length-1,target));d.target=target;
  d.rows.forEach((row,k)=>{if(k===d.index)return;const shift=k>d.index&&k<=target?-d.height:k<d.index&&k>=target?d.height:0;row.style.transform=shift?`translateY(${shift}px)`:'';row.toggleAttribute('data-shifted',!!shift);});
 };
 const tick=()=>{
  const d=drag.current;if(!d?.lifted)return;
  const box=d.scroll===document.scrollingElement||d.scroll===document.documentElement?{top:0,bottom:innerHeight}:d.scroll.getBoundingClientRect();
  const speed=d.y<box.top+edge?-Math.ceil((box.top+edge-d.y)/6):d.y>box.bottom-edge?Math.ceil((d.y-box.bottom+edge)/6):0;
  if(speed){d.scroll.scrollTop+=speed;update();}
  d.frame=requestAnimationFrame(tick);
 };
 const lift=()=>{
  const d=drag.current;if(!d||d.lifted)return;d.lifted=true;
  d.rows=[...listRef.current.querySelectorAll('[data-queue-row]')];
  d.centers=d.rows.map(r=>{const b=r.getBoundingClientRect();return b.top+b.height/2;});
  d.row=d.rows[d.index];d.height=d.row.getBoundingClientRect().height;
  d.row.setAttribute('data-dragging','');document.documentElement.setAttribute('data-queue-dragging','');
  if(d.hold){try{d.grip.setPointerCapture(d.pointer);}catch{}}
  navigator.vibrate?.(8);update();d.frame=requestAnimationFrame(tick);
 };
 /** Props for the grip of the row at `index` (in the shown order). */
 const grip=(index,item)=>({
  'data-queue-grip':'',
  onPointerDown:e=>{
   if(disabled||drag.current||index<firstMovable||!e.isPrimary||e.button!==0)return;
   e.preventDefault();e.stopPropagation();
   const scroll=scroller(listRef.current);
   drag.current={pointer:e.pointerId,id:item.id,index,target:index,min:firstMovable,grip:e.currentTarget,startY:e.clientY,y:e.clientY,scroll,scrollStart:scroll.scrollTop,lifted:false};
   try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
   drag.current.timer=setTimeout(lift,liftMs);
  },
  onPointerMove:e=>{const d=drag.current;if(!d||d.pointer!==e.pointerId)return;d.y=e.clientY;if(!d.lifted&&Math.abs(d.y-d.startY)>=startPx){clearTimeout(d.timer);lift();}update();},
  onPointerUp:e=>stop(e,false),
  onPointerCancel:e=>stop(e,true),
  onLostPointerCapture:e=>stop(e,true),
  onClick:e=>e.stopPropagation(),
 });
 /** 3.30.5: a long press anywhere on a waiting row lifts it too; moving before that scrolls as usual. */
 const row=(index,item)=>({
  onPointerDown:e=>{
   if(disabled||drag.current||index<firstMovable||!e.isPrimary||e.button!==0||e.target.closest('[data-queue-grip],[data-no-hold]'))return;
   const scroll=scroller(listRef.current);
   drag.current={pointer:e.pointerId,id:item.id,index,target:index,min:firstMovable,grip:e.currentTarget,startY:e.clientY,startX:e.clientX,y:e.clientY,scroll,scrollStart:scroll.scrollTop,lifted:false,hold:true};
   drag.current.timer=setTimeout(lift,holdMs);
  },
  onPointerMove:e=>{const d=drag.current;if(!d?.hold||d.pointer!==e.pointerId)return;d.y=e.clientY;if(!d.lifted){if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>holdSlop){clearTimeout(d.timer);drag.current=null;}return;}update();},
  onPointerUp:e=>{if(drag.current?.hold)stop(e,false);},
  onPointerCancel:e=>{if(drag.current?.hold)stop(e,true);},
  onLostPointerCapture:e=>{if(drag.current?.hold&&drag.current.lifted)stop(e,true);},
  onContextMenu:e=>{if(drag.current?.hold)e.preventDefault();},
 });
 /* 3.30.6 (owner, 29 December 2026: "De queu besturen op die streepjes werkt niet goed"): iPhone Safari only honours
  * preventDefault() on a touchmove whose listener was already there when the finger came down; one added once the row
  * lifts is ignored, so the page scrolled away under a lifted row and the drag was cancelled. The list now keeps one
  * non-passive listener for as long as it is shown, and it only stops the scroll while a row is lifted. */
 const held=useRef(null);
 useEffect(()=>{
  const node=listRef.current;if(held.current?.node===node)return;
  held.current?.node?.removeEventListener('touchmove',held.current.noScroll);held.current=null;if(!node)return;
  const noScroll=e=>{if(drag.current?.lifted&&e.cancelable)e.preventDefault();};
  node.addEventListener('touchmove',noScroll,{passive:false});held.current={node,noScroll};
 });
 useEffect(()=>()=>{held.current?.node?.removeEventListener('touchmove',held.current.noScroll);},[]);
 useEffect(()=>()=>{const d=drag.current;if(d){clearTimeout(d.timer);cancelAnimationFrame(d.frame);document.documentElement.removeAttribute('data-queue-dragging');}},[]);
 return {ordered,grip,row,dragging:()=>!!drag.current?.lifted};
}
