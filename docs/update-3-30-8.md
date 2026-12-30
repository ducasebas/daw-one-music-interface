# GUI 3.30.8 · LIKES

Based on published 3.30.7 (main `c66379d`). Light path: only `src/polish-3-30-7.css` and the version files change.

## Why

On 30 December 2026 the owner asked whether the number in the middle of the volume knob was aligned and styled. It was not: an inherited 10 px left margin on the number put it about 8 px right of centre, and the safe-level mark on the track showed through the enlarged knob.

## What changes

- The number in the knob has no margin, is centred and uses tabular figures with slightly tighter spacing.
- The knob lies above the safe-level mark (`z-index`), so the mark no longer shows through it.

## Tests

Measured in Chromium at 1280×800: the number's centre is within 0.1 px of the knob's centre at every level measured (62–64 %).
