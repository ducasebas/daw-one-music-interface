import React,{useEffect,useRef,useState} from 'react';
import {tr} from '../shared/i18n.js';
import {useAudioMeasurement} from './AudioVisualizer.jsx';
import {BeatDetector,effectStyle,effectStyles} from '../shared/visual-effects.js';
/**
 * 3.28.7: Now Playing "Visual effects" — a light show behind the song. The genre picks the style; real beats come from
 * the PCM reader. One canvas, drawn at most 30 times a second (20 on the Pi 3 profile), at device pixel ratio 1, and
 * stopped completely while paused, asleep, hidden or during an update install. Flashes are soft and at most about
 * three per second (photosensitivity), and there is no strobe.
 * Without a PCM measurement it never pretends: a calm animation runs and a small line says beats need the measurement.
 */
const maxParticles=70,maxRings=6;
export function VisualEffects({genres,active=true,playing=true,lowPower=false,reduced=false}){
 const canvas=useRef(null),style=effectStyle(genres),styleRef=useRef(style);styleRef.current=style;
 const measuring=active&&playing;
 const {audio,frames}=useAudioMeasurement(measuring,{paused:!playing,spectrum:true});
 const live=audio?.status==='pcm'||audio?.status==='silence';
 const [bpm,setBpm]=useState(null);
 useEffect(()=>{
  const el=canvas.current;if(!el||!active)return;
  const ctx=el.getContext('2d',{alpha:false});if(!ctx)return;
  const detector=new BeatDetector({minGap:340});
  let energy={bass:0,mid:0,high:0,overall:0},beatPulse=0,flash=0,raf=0,last=0,t0=performance.now(),width=0,height=0,shownBpm=null;
  const rings=[],particles=[];
  const resize=()=>{const r=el.getBoundingClientRect();width=Math.max(1,Math.round(r.width));height=Math.max(1,Math.round(r.height));el.width=width;el.height=height;};
  resize();const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;observer?.observe(el);
  const unsubscribe=frames?.subscribe?.(value=>{
   const m=value?.measurement;if(!m||!Array.isArray(m.bandsDb))return;
   const now=performance.now(),r=detector.feed(m.silent?null:m.bandsDb,now);
   energy={bass:r.bass,mid:r.mid,high:r.high,overall:r.overall};
   if(r.beat)onBeat(r.strength);
   if(r.bpm&&r.bpm!==shownBpm){shownBpm=r.bpm;setBpm(r.bpm);}
  });
  function onBeat(strength){
   const s=effectStyles[styleRef.current];beatPulse=1;flash=Math.min(.24,s.flash*strength*.4);
   if(reduced)return;
   if(Math.random()<s.rings+.2&&rings.length<maxRings)rings.push({r:40,a:.55+strength*.3,hue:s.hues[rings.length%3]});
   const burst=Math.round((8+strength*18)*s.particles);
   for(let i=0;i<burst&&particles.length<maxParticles;i++){const a=Math.random()*Math.PI*2,v=(1.5+Math.random()*4.5)*(lowPower?.8:1);particles.push({x:width/2,y:height*.45,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.2,life:1,hue:s.hues[i%3]+Math.random()*20-10,size:2+Math.random()*3.5});}
  }
  const cadence=1000/(lowPower?20:30);
  function draw(now){
   raf=requestAnimationFrame(draw);
   if(now-last<cadence)return;const dt=Math.min(3,(now-last)/16.7);last=now;
   const s=effectStyles[styleRef.current],time=(now-t0)/1000*s.speed;
   // Without a measurement, a slow breathing instead of beats.
   const e=live?energy:{bass:.25+.12*Math.sin(time*.9),mid:.3+.1*Math.sin(time*.6+1),high:.2,overall:.3};
   ctx.globalCompositeOperation='source-over';
   ctx.fillStyle=`rgba(6,8,12,${reduced?.5:.28})`;ctx.fillRect(0,0,width,height);
   ctx.globalCompositeOperation='lighter';
   const cx=width/2,cy=height*.45,base=Math.min(width,height);
   // Core glow, breathing with the overall level and kicked by beats.
   const glow=base*(.32+e.overall*.35+beatPulse*.12),hue=s.hues[0]+Math.sin(time*.2)*18;
   let g=ctx.createRadialGradient(cx,cy,0,cx,cy,glow);g.addColorStop(0,`hsla(${hue},90%,60%,${.18+e.bass*.3+beatPulse*.2})`);g.addColorStop(1,'hsla(0,0%,0%,0)');ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
   // Waves: soft ribbons for calm styles.
   if(s.waves>.1){for(let k=0;k<3;k++){ctx.beginPath();const amp=height*(.04+e.mid*.1)*s.waves,y0=height*(.7+k*.09);for(let x=0;x<=width;x+=24){const y=y0+Math.sin(x/width*Math.PI*(2+k)+time*(1+k*.3))*amp;x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.strokeStyle=`hsla(${s.hues[k]},80%,60%,${.10+e.mid*.18})`;ctx.lineWidth=18+e.bass*24;ctx.stroke();}}
   // Stage beams from the bottom corners, sweeping with the music.
   if(s.beams>.1){for(let k=0;k<4;k++){const fromLeft=k%2===0,x0=fromLeft?width*(.04+k*.03):width*(.96-k*.03),angle=(fromLeft?-1:1)*(.35+.3*Math.sin(time*(.7+k*.15)+k));const len=height*1.3,spread=.06+e.high*.05;const a1=-Math.PI/2+angle-spread,a2=-Math.PI/2+angle+spread;ctx.beginPath();ctx.moveTo(x0,height);ctx.lineTo(x0+Math.cos(a1)*len,height+Math.sin(a1)*len);ctx.lineTo(x0+Math.cos(a2)*len,height+Math.sin(a2)*len);ctx.closePath();g=ctx.createLinearGradient(x0,height,x0,0);g.addColorStop(0,`hsla(${s.hues[k%3]},95%,62%,${(.08+e.mid*.16+beatPulse*.12)*s.beams})`);g.addColorStop(1,'hsla(0,0%,0%,0)');ctx.fillStyle=g;ctx.fill();}}
   // Rings that ride out from the centre on each beat.
   for(let i=rings.length-1;i>=0;i--){const ring=rings[i];ring.r+=(6+e.bass*10)*dt;ring.a*=Math.pow(.955,dt);ctx.beginPath();ctx.arc(cx,cy,ring.r,0,Math.PI*2);ctx.strokeStyle=`hsla(${ring.hue},90%,65%,${ring.a})`;ctx.lineWidth=3+ring.a*6;ctx.stroke();if(ring.a<.03||ring.r>base*1.2)rings.splice(i,1);}
   // Sparks.
   for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.05*dt;p.vx*=Math.pow(.985,dt);p.life-=.018*dt;if(p.life<=0){particles.splice(i,1);continue;}ctx.beginPath();ctx.arc(p.x,p.y,p.size*(.5+p.life),0,Math.PI*2);ctx.fillStyle=`hsla(${p.hue},95%,65%,${p.life*.8})`;ctx.fill();}
   // A soft wash of light on the beat (capped low; never a strobe).
   if(flash>.005){ctx.fillStyle=`hsla(${s.hues[1]},80%,70%,${flash})`;ctx.fillRect(0,0,width,height);flash*=Math.pow(.78,dt);}
   beatPulse*=Math.pow(.86,dt);
  }
  raf=requestAnimationFrame(draw);
  const visibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else if(!raf){last=0;raf=requestAnimationFrame(draw);}};
  document.addEventListener('visibilitychange',visibility);
  return()=>{cancelAnimationFrame(raf);observer?.disconnect();unsubscribe?.();document.removeEventListener('visibilitychange',visibility);};
 },[active,frames,live,lowPower,reduced]);
 return <div className="visual-effects" data-style={style} data-live={live||undefined} aria-hidden="true">
  <canvas ref={canvas}/>
  <span className="visual-effects-label">{tr(effectStyles[style].label)}{live&&bpm?` · ${bpm} BPM`:''}{!live&&<em>{' · '+tr('beats need the audio measurement')}</em>}</span>
 </div>;
}
