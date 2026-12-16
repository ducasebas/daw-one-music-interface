/**
 * 3.29.6: two colours for the beat looks, taken from the album cover (RGBA pixels of a small copy of it).
 * The most vivid colour leads; the second is the most vivid one with a clearly different hue. Dull, very dark or very
 * light covers fall back to the skin's accent (null). Pure, so it is tested with plain arrays.
 */
const hsl=(r,g,b)=>{r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2,d=max-min;
 if(!d)return {h:0,s:0,l};const s=d/(1-Math.abs(2*l-1));let h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360;return {h,s,l};};
export function coverPalette(pixels){
 const found=[];
 for(let i=0;i+3<pixels.length;i+=4){
  if(pixels[i+3]<200)continue;const c=hsl(pixels[i],pixels[i+1],pixels[i+2]);
  if(c.l<.12||c.l>.9)continue;found.push({...c,score:c.s*(1-Math.abs(c.l-.55))});
 }
 if(!found.length)return null;
 found.sort((a,b)=>b.score-a.score);const first=found[0];if(first.s<.22)return null;
 const apart=(a,b)=>{const d=Math.abs(a-b)%360;return Math.min(d,360-d);};
 const second=found.find(c=>c.s>=.18&&apart(c.h,first.h)>=40)||{h:(first.h+40)%360,s:first.s,l:first.l};
 const css=c=>`hsl(${Math.round(c.h)} ${Math.round(Math.min(.9,Math.max(.45,c.s))*100)}% ${Math.round(Math.min(.68,Math.max(.5,c.l))*100)}%)`;
 return {lead:css(first),second:css(second)};
}
