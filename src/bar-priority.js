// 3.29.5 (owner: "de header en footer bedienen moet prioriteit krijgen, soms haperen ze"): while a bar slides, the
// Retro ride skips its canvas paints so the slide has the GPU and main thread to itself. The scene keeps its last frame.
let busyUntil=0;
export const slideMs=760;
export function markBarsMoving(now=performance.now()){busyUntil=Math.max(busyUntil,now+slideMs);}
export function barsBusy(now=performance.now()){return now<busyUntil;}
