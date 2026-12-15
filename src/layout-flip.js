import {useRef,useLayoutEffect} from 'react';
import {flipFrom} from './footer-flip.js';

/**
 * 3.29.4 (owner, 15 December 2026: "bij wisselen van modus op now playing animeer de elementen op het scherm als ze
 * verplaatst worden ... Maak er meer een geheel van"): when Now Playing changes mode (visualizer, Retro ride, look),
 * the cover, text, buttons, visualizer and widgets glide from their old place to the new one, the same FLIP technique
 * as the footer (measure before, measure after, animate the difference). Only transform and opacity are animated; nothing
 * animates with Animations off, the Pi 3 profile or reduced motion.
 */
export const nowPlayingParts={
 cover:{selector:':scope>:is(.m2-cover,.real-artwork)',scale:true},
 track:{selector:':scope>.m2-track'},
 controls:{selector:'.m2-artwork-controls'},
 visualizer:{selector:':is(.audio-spectrum,.audio-meters,.audio-light-bars)'},
 widgets:{selector:':scope>.np-widgets',scale:false},
};
export const settleMs=1500,layoutFlipMs=520,layoutFlipEase='cubic-bezier(.33,.9,.3,1)';
function measure(root,parts){
 const rects=new Map();
 for(const [name,{selector}] of Object.entries(parts)){const el=root.querySelector(selector);if(el){const r=el.getBoundingClientRect();if(r.width&&r.height)rects.set(name,r);}}
 return rects;
}
/** The keyframes that bring an element from its old box to its new one; pure, so it can be tested without a browser. */
export function layoutKeyframes(before,after,scale=false){
 const {dx,dy}=flipFrom(before,after);
 const sx=before.width/after.width,sy=before.height/after.height,resized=Math.abs(sx-1)>.02||Math.abs(sy-1)>.02;
 if(!dx&&!dy&&!resized)return null;
 const size=scale&&resized?` scale(${sx.toFixed(3)},${sy.toFixed(3)})`:'';
 // A text block that changes width cannot be scaled without distortion: it moves and fades back in instead.
 const fade=!scale&&resized&&(Math.abs(sx-1)>.25||Math.abs(sy-1)>.25);
 return [{transform:`translate(${dx}px,${dy}px)${size}`,opacity:fade?.4:1},{transform:'none',opacity:1}];
}
export function useLayoutFlip(ref,layout,enabled,parts=nowPlayingParts){
 const last=useRef(layout),before=useRef(null),born=useRef(null);
 if(born.current===null)born.current=performance.now();
 // Render phase, before React changes the DOM: remember where everything is now. The settings that arrive just after a
 // start also change the mode; that first layout settles in place instead of gliding.
 if(last.current!==layout){before.current=enabled&&ref.current&&performance.now()-born.current>settleMs?measure(ref.current,parts):null;last.current=layout;}
 useLayoutEffect(()=>{
  const old=before.current;before.current=null;const root=ref.current;
  if(!old||!root||typeof root.animate!=='function'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const [name,{selector,scale}] of Object.entries(parts)){
   const el=root.querySelector(selector);if(!el)continue;const now=el.getBoundingClientRect();if(!now.width||!now.height)continue;
   const from=old.get(name);
   if(!from){el.animate([{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'none'}],{duration:layoutFlipMs,easing:layoutFlipEase,delay:120,fill:'backwards'});continue;}
   const frames=layoutKeyframes(from,now,scale);if(frames)el.animate(frames,{duration:layoutFlipMs,easing:layoutFlipEase});
  }
 },[layout]);
}
