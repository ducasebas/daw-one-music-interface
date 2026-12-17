// 3.29.5 (owner: "de header en footer bedienen moet prioriteit krijgen, soms haperen ze"): while a bar slides, the
// Retro ride skips its canvas paints so the slide has the GPU and main thread to itself. The scene keeps its last frame.
// 3.29.10 (owner, 17 December 2026: "pauzeren hem maar maken hem ook donker zodat het duidelijk is dat de animatie
// pauzeert"): while it is paused the page carries data-bars-moving, and the stylesheet dims the scene.
let busyUntil=0,timer=null;
export const slideMs=760;
export function markBarsMoving(now=performance.now()){
 busyUntil=Math.max(busyUntil,now+slideMs);
 const root=globalThis.document?.documentElement;if(!root)return;
 root.dataset.barsMoving='';clearTimeout(timer);
 timer=setTimeout(()=>{delete root.dataset.barsMoving;},Math.max(0,busyUntil-now));
}
export function barsBusy(now=performance.now()){return now<busyUntil;}
