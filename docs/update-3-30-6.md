# GUI 3.30.6 · LIKES

Based on published 3.30.5 (main `e87e92e`). Light path: no `deploy/` or host files change; the planner stays at `none` against `tests/fixtures/ota-3.28.3`.

## Why

On 29 December 2026 the owner reported: "De queu besturen op die streepjes werkt niet goed" (no device or symptom given). Two causes were found in the code:

- On iPhone Safari a lifted row (long press on the row) did not hold the page still. 3.30.5 added its non-passive `touchmove` listener only once the row lifted; WebKit on iOS ignores `preventDefault()` from a listener added after the finger came down, so the page scrolled and the drag was cancelled.
- The song that Music Assistant already buffers (`index_in_buffer` past `current_index`) had a grip, but the server refuses to move it or to drop anything above it ("This song is already on its way"). With many players this is the first waiting song for most of the current song.

## What changes

- **`src/queue-drag.js`:** the list keeps one non-passive `touchmove` listener for as long as it is shown; it only prevents scrolling while a row is lifted. At the drop, the song is found again by its id, so a queue that changed under the finger does not move the wrong song.
- **Locked songs:** `normalizeMusic` reports `locked` (buffered waiting songs, 0–3); the phone view passes it on. On the wall and the phone these songs get no grip (a hint on hover) and no long press, and nothing can be dropped above them.

## Tests

- `tests/queue-drag-3-30-6.test.js`: `locked` from Music Assistant and in the phone view.
- `tests/browser/release-3-30-6.spec.js`: a finger long press on a phone row holds the page still and moves the song; the buffered song has no grip and a drop above it lands below it.

## Not verified

- On a real iPhone and against a real Music Assistant: Chromium cannot reproduce the WebKit listener rule, so the first fix is based on how iOS Safari handles touch listeners.
