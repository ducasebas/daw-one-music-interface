# GUI 3.30.9 · LIKES

Based on main `3ba29e5` (3.30.8). The owner reported 3.30.5 working on 30 December 2026 ("Ja lijkt allemaal te werken"). Light path: no `deploy/` or host files change; the planner stays at `none` against `tests/fixtures/ota-3.28.3`.

## Why

The owner hears small ticks at low volume (first reported for 3.30.3, "tikjes"). Automatic sound is probably off, so its EQ writes may not be the cause. A read-only SSH script (`tools/tick-check.sh`) took too many steps; on 31 December 2026 the owner asked: "fix dit helemaal voor mij, niet zo veel stappen, doe het automatisch".

## What changes

- **Tick check, built in** (`server/tick-check.js`, read-only):
  - Settings → Sound → **Find ticks**. One button starts a 3-minute measurement. While it runs, a large **I hear a tick** button marks each tick. Stop early with "Stop and show the result".
  - Four times a second TuneBox reads:
    - the amplifier's ALSA state, hardware pointer and free buffer (`/proc/asound/…/pcm0p/sub0/status`);
    - the CPU frequency;
    - the firmware throttle flags;
    - Wi-Fi bytes;
    - once a second, the INA228 supply voltage when it is available.
  - It also notes, with their names, the manager commands that TuneBox itself sends (amplifier writes, amplifier reads and other system tasks), as well as song changes.
  - Afterwards it compares each tick with what happened from 2 s before to 0.4 s after it. It reports per cause how many ticks it explains against what random taps would hit, and labels each cause likely, possible or not related.
  - When no tick coincides with anything, it says the cause is then most likely electrical (amplifier noise at low volume, a ground loop or the power supply), not the software.
  - It also lists settings that can tick without an event:
    - under-voltage or throttling since boot;
    - automatic sound on;
    - volume make-up active;
    - rate conversion;
    - a small buffer;
    - audio analysis on.
  - The result shows the amplifier's rate, format and buffer, and the volume.
  - It never changes a volume, gain, EQ, service or setting and starts no program. Samples stay in memory; only the result is kept until the next check.
- **API:**
  - `GET /api/diagnostics/ticks` (Settings unlocked).
  - `POST /api/diagnostics/ticks` with `start` (30–600 s, default 180), `mark`, `stop` or `cancel`. Start, stop and cancel need Settings unlocked; mark needs only this screen's control token.
  - The snapshot carries a short `tickCheck` status.
- **Phone remote:**
  - Owner phones get a **Find ticks** card under More (start, short result).
  - While a check runs, the same large **I hear a tick** button appears on Now Playing, so the owner can listen away from the screen.
  - `POST /api/remote/ticks` (`start`, `mark`, `stop`) is for owner phones only; guests see the card greyed.
- `tools/tick-check.sh` stays as a fallback for SSH. It is read-only, like the built-in check.

- **Idle preloading** (`src/idle-preload.js`, from 3.30.5) waits until 10 s after start. On a fast CI machine it could fetch Settings within the first second; the offline test that checks Settings is not loaded at start then failed on main after the merge. It also keeps the Pi calmer while it starts.

## Not changed

- The amplifier, channel gains (−9 dB), EQ, the player's buffers and the manager are unchanged; `deploy/` is untouched.
- A cause found by the check is fixed in a later, separate update.

## Validation

See [update-3-30-9-validation.md](update-3-30-9-validation.md).
