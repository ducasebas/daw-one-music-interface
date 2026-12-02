# GUI 3.25.0 · RADIO

Release `2026.12.02-radio.7`, service-worker cache 95. Builds on [3.24.0](update-3-24-0.md), installed on 2 December 2026. The owner asked for the screen to dim during installation on 2 December 2026.

## Change

New `server/install-dim.js`, wired into `server/index.js`.
- **When it dims.** Every 2 s the server reads the updater's phase. During `downloading`, `verifying`, `preparing`, `installing`, `restarting` and `checking-health`, it sets the display to manual 5 %.
- **How.** It writes the saved display settings, which the display service already reads four times a second, so no system file changes. The progress stays visible.
- **Restoring.** The owner's brightness mode and level are saved first in `/var/lib/daw-one-state/install-dim.json`. They come back as soon as the phase ends: installed, error, up to date or idle.
- **After a restart or a power cut.** The new process restores from that file, also after the app restart at the end of an install or a power cut in the middle.
- **Unchanged.** The other display settings. `checking` is light and does not dim.

The light path holds: no `deploy/` changes.

## Validation

- `tests/install-dim.test.js` covers:
  - dimming only in the heavy phases, once;
  - restoring the manual level, with the other display settings untouched;
  - restoring automatic brightness through a new process after a restart mid-install;
  - an error restoring at once;
  - a damaged record being ignored.
- Unit tests: 609 pass.
- Browser tests around updates pass, 25 tests: `update-progress`, `manual-update`, `appliance-update`, `updates`, `update-sheet`.
