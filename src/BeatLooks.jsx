import React,{useEffect,useRef,useState} from 'react';
import {tr} from '../shared/i18n.js';
import {coverPalette} from '../shared/cover-palette.js';
import './beat-looks.css';

/**
 * 3.29.6 (owner, 15 December 2026: "kunnen we nog een visualizer bedenken nu we het tempo goed hebben?" → "Allevier").
 * Looks on the locked tempo of 3.29.5, all driven by one beat source (beat-source.js):
 * - PulseRing: a thin ring leaves the cover on every beat; bigger and brighter on beat one of the bar.
 * - CountLights: lamps count the measured bar (1-2-3 or 1-2-3-4) on the time row, with the tempo beside them.
 * - BeatGlow: the background breathes softly on the beat in the cover's colours; every eight bars the colour turns.
 * 3.29.7 (owner: "light organ mag weg, is heel lelijk"): the light organ was removed. Beat one is only emphasised when
 * the bar was actually heard (beat-bar.js); otherwise every beat looks the same.
 * Only transform and opacity change per beat (compositor work); reduced motion keeps everything still.
 */
const reducedMotion=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch{return false;}};

/** The cover's two most vivid colours as --beat-lead / --beat-second on the given element (skin accent without them). */
export function useCoverColours(ref,src){
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  const clear=()=>{el.style.removeProperty('--beat-lead');el.style.removeProperty('--beat-second');};
  if(!src){clear();return;}
  let cancelled=false;const image=new Image();image.decoding='async';
  image.onload=()=>{if(cancelled)return;try{const canvas=document.createElement('canvas');canvas.width=canvas.height=16;const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0,16,16);
   const palette=coverPalette(context.getImageData(0,0,16,16).data);if(!palette){clear();return;}el.style.setProperty('--beat-lead',palette.lead);el.style.setProperty('--beat-second',palette.second);}catch{clear();}};
  image.onerror=()=>{if(!cancelled)clear();};image.src=src;
  return()=>{cancelled=true;image.onload=image.onerror=null;};
 },[ref,src]);
}

export function PulseRing({source}){
 const ref=useRef(null);
 useEffect(()=>{
  const el=ref.current;if(!el)return;const rings=[...el.children];let next=0;
  const place=()=>{const cover=el.parentElement?.querySelector(':scope>.m2-cover,:scope>.real-artwork,:scope>.m2-artwork-wrap');if(!cover)return false;
   const box=[cover.offsetLeft,cover.offsetTop,cover.offsetWidth,cover.offsetHeight].join(' ');if(el.dataset.box!==box){el.dataset.box=box;Object.assign(el.style,{left:cover.offsetLeft+'px',top:cover.offsetTop+'px',width:cover.offsetWidth+'px',height:cover.offsetHeight+'px'});}return true;};
  return source.subscribe(value=>{
   if(!value.beat||!value.bar||reducedMotion()||!place())return;
   const down=value.bar.downbeat,ring=rings[next++%rings.length],period=value.period||500;
   ring.dataset.down=down?'true':'false';
   ring.animate([{transform:'scale(1)',opacity:down?.95:.6},{transform:`scale(${down?1.14:1.08})`,opacity:0}],{duration:Math.min(1200,Math.max(420,period*(down?1.7:1.15))),easing:'cubic-bezier(.15,.7,.3,1)'});
  });
 },[source]);
 return <div className="beat-rings" ref={ref} aria-hidden="true"><i/><i/><i/></div>;
}

export function CountLights({source,bpm,measuring}){
 const ref=useRef(null);
 useEffect(()=>{
  const el=ref.current;if(!el)return;const lamps=[...el.querySelectorAll('i')];
  return source.subscribe(value=>{
   if(value.idle){delete el.dataset.count;return;}
   if(!value.beat||!value.bar)return;
   // 3.29.7: the bar length is measured (3 or 4); without a clear beat one no lamp claims to be "1".
   if(!value.bar.count){delete el.dataset.count;delete el.dataset.meter;return;}
   const count=value.bar.count,lamp=lamps[count-1];el.dataset.count=String(count);el.dataset.meter=String(value.bar.meter);
   if(lamp&&!reducedMotion())lamp.animate([{transform:'scale(1.4)'},{transform:'scale(1)'}],{duration:Math.max(220,(value.period||500)*.9),easing:'ease-out'});
  });
 },[source]);
 return <div className="beat-count" ref={ref} data-live={bpm?'true':undefined} aria-label={bpm?`${bpm} BPM`:tr('measuring tempo…')}>
  <span aria-hidden="true"><i/><i/><i/><i/></span><small>{bpm?`${bpm} BPM`:measuring?tr('measuring tempo…'):''}</small>
 </div>;
}

export function BeatGlow({source}){
 const ref=useRef(null);
 useEffect(()=>{
  const el=ref.current;if(!el)return;const layers=[...el.children];let front=0;
  // Now Playing keeps its own positioning (the overlay layouts depend on it), so the glow is placed over its box by script.
  const place=()=>{const box=el.parentElement;if(!box)return false;const key=[box.offsetLeft,box.offsetTop,box.offsetWidth,box.offsetHeight].join(' ');
   if(el.dataset.box!==key){el.dataset.box=key;Object.assign(el.style,{left:box.offsetLeft-24+'px',top:box.offsetTop-40+'px',width:box.offsetWidth+48+'px',height:box.offsetHeight+80+'px'});}return true;};
  return source.subscribe(value=>{
   if(value.idle){layers.forEach(l=>{l.style.opacity='0';});return;}
   if(!value.beat||!value.bar||reducedMotion()||!place())return;
   if(value.bar.phrase){layers[front].animate([{opacity:.12},{opacity:0}],{duration:2400,fill:'forwards',easing:'ease-in-out'});front=1-front;}
   const layer=layers[front],down=value.bar.downbeat;layer.style.opacity='.12';
   layer.animate([{opacity:down?.42:.26},{opacity:.12}],{duration:Math.max(300,(value.period||500)*(down?1.4:.95)),easing:'cubic-bezier(.2,.6,.3,1)'});
  });
 },[source]);
 return <div className="beat-glow" ref={ref} aria-hidden="true"><i data-colour="lead"/><i data-colour="second"/></div>;
}
