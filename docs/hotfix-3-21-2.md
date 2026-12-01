# GUI 3.21.2 · RADIO (hotfix)

Release `2026.12.01-radio.3`, service-worker cache 91. Builds on [3.21.1](hotfix-3-21-1.md).

## Observed (1 December 2026, evening)

After the resets that afternoon, a resume reported `"standby":false`, yet both channel gains stayed at −110 dB and there was no sound.
- **Why the resume restored nothing.** The manager's standby record (`/var/lib/daw-one-manager/standby.json`), which holds the gains to restore, was gone.
- **Why the gains were at −110 dB.** ALSA had stored the muted gains at a shutdown, and restores them at every boot.
- **The manual fix.** The owner set both channels back to the configured −9 dB with `amixer … cset` and stored them with `alsactl store`.
- **The owner's verdict.** "Not a desirable situation for users later."

## Change

New `server/amp-level.js`, `AmpLevelGuard`, wired into `server/index.js`.
- **Remembers.** It keeps the last healthy channel gains (both above their minimum) in `/var/lib/daw-one-state/amp-level.json`:
  - every ten minutes while not paused or lowered;
  - after every check that finds the amplifier audible.
- **Checks.** It checks the gains:
  - after an automatic resume;
  - after a manual resume, from the screen or the button;
  - 15 s after every start, after the boot restore.
- **Restores.** When the amplifier is neither paused nor lowered on purpose, but both gains sit at their minimum, it puts the remembered gains back through the manager's validated `dsp-set`:
  - never above the remembered values;
  - never above 0 dB;
  - the EQ-headroom rule still applies.
- **A new device without a memory** gets TuneBox's standard 0 dB, the same as Sound → Reset. The owner asked not to make it lower than needed. The manager's headroom rule still lowers it automatically when the EQ boosts.
- **Leaves alone:**
  - an active local pause or a lowered local volume;
  - Bluetooth, sync, measurements or an update in progress;
  - an amplifier with one audible channel;
  - an unsupported or unavailable amplifier.
- **Never touches** Music Assistant volumes, rooms or queues.

No `deploy/` files change. The manager's existing `dsp` and `dsp-set` commands are used, so the update takes the light path.

## Validation

`tests/amp-level.test.js` covers:
- restoring the remembered level, across a restart, with only `dsp` and `dsp-set` calls;
- the first level on a new device;
- skipping a pause, a lowered volume or a blocked source, and leaving one audible channel alone;
- unsupported, failing and refused cases, and a damaged memory;
- never remembering silent gains, and one shared run for parallel calls.
