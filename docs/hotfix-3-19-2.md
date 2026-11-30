# GUI 3.19.2 · MOTION (hotfix)

Release `2026.12.01-motion.3`, service-worker cache 86. Builds on [3.19.1](hotfix-3-19-1.md).

## Observed (30 November 2026, 23:30)

The owner tapped Install with music playing in the sync group "Overal" and reports doing nothing else. The journal of that boot shows:
- 23:30:10: manager action `check`;
- 23:30:17: manager action `power-off`, accepted;
- then a clean shutdown.

The Pi stayed off until about 23:51. There is no physical button service (`daw-one-button` is inactive) and no `gpio-shutdown` overlay. The request therefore came from the on-screen power-off dialog, by misplaced or stray taps; which taps is not established. The update itself never started.

## Change

`src/PowerControls.jsx`: the dialog's confirm button needs a continuous 1.5 s press, by touch, mouse, or Enter/Space held down. A fill shows the progress, and releasing early cancels. A plain tap or click does nothing.

No `deploy/` changes, so the update takes the light path.

## Validation

`tests/browser/wall.spec.js` has two power-off tests:
- a plain click leaves the dialog open, and a hold powers off (in the simulator);
- a manager refusal keeps the dialog open.
