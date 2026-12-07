import {useRef,useLayoutEffect} from 'react';

/**
 * 3.28.4 (owner, 7 December 2026: "als ie switched tussen compact en full, laat de knoppen naar de juiste plek bewegen"):
 * when the footer switches between its full Now Playing layout and the compact layout, the buttons glide from their old
 * place to the new one (FLIP: measure before, measure after, animate the difference). Only transform and opacity are
 * animated, so the GPU composites it; nothing animates with Animations off or reduced motion.
 */
export const flipParts={current:'.m2-current',previous:'.m2-transport>button:first-child',play:'.m2-play',next:'.m2-transport>button:last-child',radio:'.m2-radio',keep:'.m2-keep-playing',volume:'.touch-volume-readout',minus:'.touch-volume-step@0',plus:'.touch-volume-step@1',slider:'.touch-volume-slider'};
/** `selector@n` picks the n-th match. */
const pick=(root,selector)=>{const [css,n]=selector.split('@');return n===undefined?root.querySelector(css):root.querySelectorAll(css)[Number(n)]||null;};
export const flipMs=420,flipEase='cubic-bezier(.2,.8,.2,1)';
function measure(root){
 const rects=new Map();
 for(const [name,selector] of Object.entries(flipParts)){const el=pick(root,selector);if(el){const r=el.getBoundingClientRect();if(r.width&&r.height)rects.set(name,r);}}
 return rects;
}
/** The transform that puts an element back at its old place; pure, so it can be tested without a browser. */
export function flipFrom(before,after){
 const dx=(before.left+before.width/2)-(after.left+after.width/2),dy=(before.top+before.height/2)-(after.top+after.height/2);
 const sx=before.width/after.width,sy=before.height/after.height,resized=Math.abs(sx-1)>.25||Math.abs(sy-1)>.25;
 return {dx:Math.round(dx),dy:Math.round(dy),resized};
}
export function useFooterFlip(ref,layout,enabled){
 const last=useRef(layout),before=useRef(null);
 // Render phase, before React changes the DOM: remember where everything is now.
 if(last.current!==layout){before.current=enabled&&ref.current?measure(ref.current):null;last.current=layout;}
 useLayoutEffect(()=>{
  const old=before.current;before.current=null;const root=ref.current;
  if(!old||!root||typeof root.animate!=='function'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const [name,selector] of Object.entries(flipParts)){
   const el=pick(root,selector);if(!el)continue;const now=el.getBoundingClientRect();if(!now.width||!now.height)continue;
   const from=old.get(name);
   if(!from){el.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:flipMs,easing:flipEase,delay:120,fill:'backwards'});continue;}
   const {dx,dy,resized}=flipFrom(from,now);if(!dx&&!dy&&!resized)continue;
   el.animate([{transform:`translate(${dx}px,${dy}px)`,opacity:resized?.35:1},{transform:'none',opacity:1}],{duration:flipMs,easing:flipEase});
  }
 },[layout]);
}
