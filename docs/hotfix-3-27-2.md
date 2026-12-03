# GUI 3.27.2 · LOCAL (hotfix)

Release `2026.12.03-local.2`, service-worker cache 100. Builds on 3.27.1.

## Problem

From 3.27.0 on, a manual install first waits for the display service to report 5 % brightness (`waitForDim` in `server/device-preparation.js`). It waited at most 4 s.

The display service (`deploy/display/control.py`) dims smoothly: at most 3 points per 0.25 s tick, and 22 % of the remaining distance near the target. From 80–100 % it reaches 5 % only after about 8–10 s. So every install from a bright screen stopped with "The display has not confirmed dimming. The update has not started." The owner reported on 3 December 2026 that the update could not get past this.

## Change

`waitForDim` now allows 12 s (`dimConfirmMs`). It is still bounded, and it still proceeds at once when the display status is missing or unsupported, as before.

## Light path

This changes `server/` only.

## Validation

`tests/device-readiness.test.js` replays the display service's ramp from 100 %. Confirmation takes longer than the former 4 s, which refused it, and finishes within 12 s.

## Workaround on 3.27.0 and 3.27.1

Set the display to manual and the lowest brightness, wait a few seconds, then install.
