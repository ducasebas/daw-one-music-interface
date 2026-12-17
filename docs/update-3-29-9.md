# GUI 3.29.9 SETTINGS — swipe thirds, tabs in step, steadier screen

Candidate `2026.12.17-settings.10`, cache 126, based on approved 3.29.8 (main `656d75a`). Light path against `tests/fixtures/ota-3.28.3`.

Only client files change: `src/edge-drag.js`, `src/MusicShell.jsx`, `src/SeekControl.jsx`, `src/main.jsx`, the new `src/snapshot-filter.js` and `src/polish-3-29-9.css`. Version, locales, tests and docs change too. No server file, no host file, no `deploy/ota` file and no dependency changes.

## Request

On 17 December 2026 the owner asked: "het swipen van header en footer is te precies, gebruik 1/3e van boven en beneden respectievelijk om te swipen. ook gaan de pijlen niet met dezelfde snelheid mee met de header en footer. bij search verdwijnt settings symbool naar rechts teveel. streep onder daw tunebox is niet uitgelijnd. check of alles efficient loopt, soms lijkt er iets van hapering te zitten in de gui terwijl de muziek smooth loopt".

## Changes

- **Swipe from a third of the screen.** On Now Playing a vertical swipe that starts in the top third moves the menu bar, one in the bottom third the player bar (`zoneSwipe` in `src/edge-drag.js`). The touch is only taken once it clearly moves vertically in the direction that changes the bar; taps and sideways swipes keep their meaning, and bars, sliders, fields and dialogs are left alone. Settings keeps its strip for the player bar, because swiping there scrolls the page.
- **Tabs move with their bar.** The tabs now move by `translate` (compositor) on the same 700 ms curve, start in the same frame as the bar, and follow the finger during a drag. The two player-bar tabs stay mounted and travel together; the leaving one is visible during the slide. Before, the header tab animated `top` on the main thread and the player-bar tab appeared only after a React render.
- **Header fits.** The header filled the panel to the pixel, so the name "DAW TuneBox" (27 px in a 158 px box) ran into the first menu button with its line 30 px short, and a wider clock or label could push the right-hand icons past the edge. The name is 24 px in a box that fits it, its line runs exactly under it, menu buttons may give a few pixels (80 px minimum), and the settings gear is pinned to the right edge. The exact shift the owner saw on Search was not reproduced in the simulator.
- **Steadier screen while music plays.** Measured in the simulator, Now Playing, production build, CPU throttled 4×, 10 s: main-thread task time 3.21 s → 1.30 s, style recalculations and layouts 311 → 44, script 0.63 s → 0.30 s.
  - The seek bar still runs its clock at 30 fps, but writes to the page only when the bar moves half a pixel or the second changes (about 3 writes a second on an 8-minute song instead of 30).
  - Live snapshots (about 30 KB, up to twice a second) no longer re-render the whole shell when only the playback clock moved and stayed within 0.25 s of where the last applied snapshot said it would be (`src/snapshot-filter.js`). Every other change is applied at once, and the clock is refreshed at least every 4 s.

## Validation

- `tests/snapshot-filter.test.js`: clock-only updates are skipped; drift, pause, any other field and the 4 s refresh are applied.
- `tests/browser/release-3-29-9.spec.js`: swipes in the top and bottom thirds hide and show both bars with the tab on the bar line mid-swipe; middle third, sideways and wrong-way swipes change nothing; a tap slides the visible player-bar tab with the bar from the first frame; the brand line matches the name and the gear stays at 1256 px in English and Dutch, also on Search.
- Physical feel on the panel (swipe comfort, smoothness during playback) is for the owner to confirm; simulator timings are not Pi measurements.
