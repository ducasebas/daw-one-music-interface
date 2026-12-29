# GUI 3.30.5 · LIKES

Based on published 3.30.4 (main `dc1f3f8`). Light path: no `deploy/` or host files change; the planner stays at `none` against `tests/fixtures/ota-3.28.3`.

## Why

On 29 December 2026 the owner reported 3.30.4 installed and working, and asked for:
- dragging in the queue instead of arrows ("liever een drietal horizontale - ingedrukt houden en slepen");
- better aligned and larger text;
- a volume slider that follows the finger;
- smoother animations.

During the work the owner added: preloading at low CPU use, a long press on the whole row, building Settings ahead, Undo, the time left, and cover preloading.

## What changes

- **Queue dragging** (`src/queue-drag.js`, wall and phone):
  - A three-line grip replaces the up/down arrows.
  - Hold the grip (180 ms, or move 6 px) or hold anywhere on a waiting row (450 ms; moving first scrolls as usual) to lift the song. It follows the finger with a transform while the other rows slide aside, and the list scrolls at its edges.
  - The playing song and songs already on their way stay where they are.
  - The new order shows at once. The player's next queue wins as soon as it arrives.
- **Server and simulator** (`shared/queue-order.js` `validShift`, `server/ma-service.js`, `shared/runtime.js`):
  - `queue-move` accepts any non-zero integer shift within the read window. The existing rules still hold: not into the buffered part, not past the last song.
  - `/api/remote/queue` gets `action: 'move'` with `shift` (owner phones only). `up` and `down` remain.
- **Undo** (wall):
  - A removal waits five seconds with the row already hidden. Undo brings the row back without touching Music Assistant. Leaving the page or starting another queue action sends the removal at once.
  - A move is undone with the reverse move.
- **Time left:** the rest of the current song plus every waiting song, on the wall and on the phone (`queueLeft` in the remote view).
- **Volume** (`src/TouchVolume.jsx`):
  - The thumb is placed from the measured track (its inset differs per place) and keeps its exact position while dragging; a re-render no longer snaps it to a whole percent.
  - On the straight slider, gentle speakers no longer halve the movement.
  - The drag cap above the safe level is unchanged.
- **Text** (`src/polish-3-30-5.css`): larger descriptions on the Settings tiles (tiles stay low), search, Discover, Rooms and queue labels; consistent check rows in Settings; buttons on the field line. The simulator queue label is translated.
- **Smoother pages:**
  - Entrance animations pause on their first frame until the new page is painted (`data-page-settling`, two frames).
  - Covers that still have to arrive fade in instead of popping in.
- **Idle preloading** (`src/idle-preload.js`):
  - With `requestIdleCallback`, one job at a time and at least 12 ms free, TuneBox fetches the Settings, source-setup and setup-journey code, and the covers of up to 24 waiting songs.
  - Once preloaded, Settings renders directly without a Suspense round (`src/DeferredPanels.jsx`; the choice is made once per mount).
  - Never during an install, while resting, or with low power or the pi3 profile.

## Measured

Opening Settings in production Chromium with a 6× CPU slowdown: long frames (over 34 ms) went from 12 to 7.

## Not verified

- Dragging against a real Music Assistant: large shifts and the buffered-item rule.
- The feel on the Pi panel.
- The low-volume ticks: still waiting for the Automatic sound test.
