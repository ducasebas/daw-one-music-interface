/**
 * 3.17.6: smoother scrolling on the Pi, which draws without a GPU (kiosk --disable-gpu). While the owner scrolls,
 * decorative animations (marquee text, spinners, meters) pause, so the CPU spends each frame on the scroll itself.
 * The attribute clears QUIET_MS after the last scroll event. Purely visual: nothing is cancelled or skipped.
 */
export const QUIET_MS=180;
export function installScrollCalm(root=document,{later=(fn,ms)=>setTimeout(fn,ms),cancel=id=>clearTimeout(id),target=root.documentElement}={}){
 let timer=null;
 const onScroll=()=>{if(timer===null)target.setAttribute('data-scrolling','true');else cancel(timer);timer=later(()=>{timer=null;target.removeAttribute('data-scrolling');},QUIET_MS);};
 root.addEventListener('scroll',onScroll,{capture:true,passive:true});
 return ()=>{root.removeEventListener('scroll',onScroll,{capture:true,passive:true});if(timer!==null)cancel(timer);target.removeAttribute('data-scrolling');};
}
