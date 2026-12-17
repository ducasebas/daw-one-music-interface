# GUI 3.29.10 SETTINGS — swiping as one movement

Candidate `2026.12.17-settings.11`, cache 127, based on published 3.29.9 (main `41e17b9`). Light path against `tests/fixtures/ota-3.28.3`.

Only client files change: `src/edge-drag.js`, `src/bar-priority.js` and `src/polish-3-29-9.css`. Version, locales, tests and docs change too. No server, host, `deploy/ota` or dependency changes.

## Request

On 17 December 2026 the owner asked "hoe maken we het swipen nog smoother?". Of five proposals they rejected pausing more work during a swipe ("5 dat vind ik eigenlijk wel lelijk"), then chose to keep the existing pause during a bar slide but dim the scene: "pauzeren hem maar maken hem ook donker zodat het duidelijk is dat de animatie pauzeert".

## Changes

- **Quick flick.** A short flick (at least 10 px past the tap slop, at 0.45 px/ms or more) opens or closes a bar; before, the finger had to travel 44 px. A drag that ends flicking back the other way keeps the bar where it was.
- **Finish at the finger's speed.** After release the bar and its tab finish the slide in 200–700 ms, set by the finger's speed over the last 100 ms and the distance left (the shell's `--bar-slide` is set for that one slide). A slow release keeps the ordinary 700 ms.
- **No jump at the start.** Past the 14 px tap slop the bar starts from where it is instead of jumping to catch the finger up.
- **One move per frame.** Touch reports are gathered and the bar is moved once per animation frame.
- **Dimmed pause.** While the Retro ride holds its frame for a bar slide (3.29.5), the page carries `data-bars-moving` and the scene dims to 45 % opacity.

## Validation

- `tests/edge-drag.test.js`: flick and flick-back decisions; release duration from speed and distance.
- `tests/browser/release-3-29-9.spec.js`: a four-step flick hides the menu bar with a slide shorter than 700 ms that hands back to the stylesheet; the Retro ride dims during a bar slide and returns to full afterwards.
- How the swipe feels on the panel is for the owner to confirm.
