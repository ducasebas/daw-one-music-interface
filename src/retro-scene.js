import {retroSize} from '../shared/retro-effects.js';

/** Original 2D artwork: a cached sky, a bounded perspective mesh and narrow
 * beat accents. No textures, blur passes, particle pool or WebGL engine. */
export function createRetroScene(canvas,budget){
 const ctx=canvas.getContext('2d',{alpha:false,desynchronized:true}),sky=document.createElement('canvas'),background=sky.getContext('2d',{alpha:false});
 if(!ctx||!background)return null;
 let w=1,h=1,palette='',pulse=0,bass=0,mid=0,high=0,travel=0,clock=0;
 const vertex=(lane,z,curve,move=false)=>{const p=(1-z)*(1-z),x=w*.5+curve*(1-p)+lane*w*.67*p,y=h*.37+h*.69*p;if(move)ctx.moveTo(x,y);else ctx.lineTo(x,y);};
 function resize(width,height){const size=retroSize(width,height,budget);if(w===size.width&&h===size.height&&sky.width===size.width&&sky.height===size.height&&canvas.width===size.width&&canvas.height===size.height)return;w=canvas.width=sky.width=size.width;h=canvas.height=sky.height=size.height;palette='';}
 function skyFor(hues){
  if(palette===hues.join(','))return;palette=hues.join(',');
  const gradient=background.createLinearGradient(0,0,0,h);gradient.addColorStop(0,`hsl(${hues[2]},57%,25%)`);gradient.addColorStop(.38,`hsl(${hues[0]},72%,43%)`);gradient.addColorStop(.55,`hsl(${hues[1]},65%,29%)`);gradient.addColorStop(1,`hsl(${hues[2]},58%,18%)`);background.fillStyle=gradient;background.fillRect(0,0,w,h);
  const glow=background.createRadialGradient(w*.5,h*.32,0,w*.5,h*.32,w*.48);glow.addColorStop(0,'#ffb286b0');glow.addColorStop(1,'#ffb28600');background.fillStyle=glow;background.fillRect(0,0,w,h);
  background.fillStyle='#ffbe87';background.beginPath();background.arc(w*.5,h*.29,h*.16,0,Math.PI*2);background.fill();
  background.save();background.beginPath();background.arc(w*.5,h*.29,h*.16,0,Math.PI*2);background.clip();background.fillStyle=`hsl(${hues[0]},65%,39%)`;for(let y=h*.29;y<h*.46;y+=h*.024)background.fillRect(w*.3,y,w*.4,h*.009);background.restore();
  for(let layer=0;layer<2;layer++){background.beginPath();background.moveTo(0,h);for(let i=0;i<=12;i++)background.lineTo(i*w/12,h*(.41+layer*.05-(.03+Math.sin(i*2.7+layer)*.055)));background.lineTo(w,h);background.fillStyle=`hsl(${hues[2]+layer*18},52%,${24-layer*4}%)`;background.fill();}
 }
 function draw(dt,signal,hues,reduced=false){
  dt=Math.max(0,Math.min(80,dt));clock+=reduced?0:dt/1000;
  const blend=1-Math.exp(-dt/70);bass+=(signal.bass-bass)*blend;mid+=(signal.mid-mid)*blend;high+=(signal.high-high)*blend;
  pulse=signal.beat?Math.max(.45,signal.strength):pulse*Math.exp(-dt/160);
  if(!reduced)travel=(travel+dt*(signal.live ? .0012+bass*.0012 : .0007))%1;
  skyFor(hues);ctx.globalCompositeOperation='source-over';ctx.drawImage(sky,0,0);
  const curve=reduced?0:Math.sin(clock*.17)*w*.09,edge=`hsl(${hues[1]},90%,72%)`;
  ctx.beginPath();vertex(-.56,0,curve,true);vertex(-.56,1,curve);vertex(.56,1,curve);vertex(.56,0,curve);ctx.closePath();ctx.fillStyle=`hsl(${hues[2]},60%,21%)`;ctx.fill();
  // Three batched paths, rather than 90 fills and per-vertex temporary arrays.
  ctx.globalAlpha=.55;
  for(let colour=0;colour<3;colour++){ctx.beginPath();for(let row=17;row>=0;row--){const z=(row+1-travel)/18,z2=Math.min(1,z+.021);for(let lane=0;lane<5;lane++){
   if(lane%3!==colour)continue;const x=(lane-2)*.2;vertex(x-.083,z,curve,true);vertex(x+.083,z,curve);vertex(x+.083,z2,curve);vertex(x-.083,z2,curve);ctx.closePath();
  }}ctx.fillStyle=`hsl(${hues[colour]},83%,${48+mid*12}%)`;ctx.fill();}ctx.globalAlpha=1;
  for(let lane=0;lane<=5;lane++){ctx.beginPath();for(let j=0;j<=16;j++)vertex((lane-2.5)*.2,j/16,curve,j===0);ctx.strokeStyle=lane===0||lane===5?edge:`hsla(${hues[lane%3]},88%,70%,.55)`;ctx.lineWidth=lane===0||lane===5?2.3:1;ctx.stroke();}
  for(const side of [-1,1])for(let i=0;i<8;i++){const z=(i+1-travel)/8,p=(1-z)*(1-z),x=w*.5+curve*(1-p)+side*(.62+Math.sin(i)*.08)*w*.67*p,y=h*.37+h*.69*p,size=Math.max(1,p*w*.022),height=size*(1.3+bass*4+high*2);ctx.fillStyle=`hsl(${hues[(i+1)%3]},85%,${52+mid*15}%)`;ctx.fillRect(x-size/2,y-height,size,height);ctx.fillStyle='#f8e4ff80';ctx.fillRect(x-size/2,y-height,size,Math.max(1,size*.15));}
  if(pulse>.015&&!reduced){const z=.06+(1-pulse)*.25;ctx.beginPath();vertex(-.5,z,curve,true);vertex(.5,z,curve);ctx.strokeStyle=`rgba(255,230,200,${pulse*.65})`;ctx.lineWidth=2+pulse*5;ctx.stroke();}
 }
 return {resize,draw};
}
