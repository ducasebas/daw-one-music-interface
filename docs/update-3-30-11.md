# GUI 3.30.11 · LIKES

Candidate `2026.12.31-likes.13`, cache 141, based on published 3.30.10 (main `5011067`). **Deliberate system update**: one more host file changes than in 3.30.10 (`deploy/manager/output-volume.mjs`, plus a two-line hook in `deploy/manager/root-adapter.mjs`), so the installed planner chooses full system maintenance (`tests/runtime-integrity.test.js`). Installer text, pacing, units and the calm-install steps are unchanged.

## Why: the owner's listening test (31 December 2026)

Ticks at low volume while music plays, first reported for 3.30.3: with every source, no fixed rhythm, gone a few steps louder. On 31 December 2026 the owner ran a read-only-then-restore SSH script at the usual low level (Digital Volume 79, Analog Gain 31 = 0 dB):

| | Ticks |
|---|---|
| A track of digital silence | no |
| Quiet music | yes |
| Same music, Analog Gain 19 (−6 dB) and Digital Volume 85 (equally loud) | no |

The amplifier is a TAS5825M in Hybrid modulation (driver default, set by device tree), which adapts its switching to the digital signal level. The result fits a low-level modulation artefact: what matters is the digital level reaching the chip, not the loudness. This is one listening test; it was not measured.

## What changes

- **Low-volume split** (`deploy/manager/output-volume.mjs`). The manager's total level (`raw`, 1 dB per step, 103 = 0 dB) is unchanged for every step. Below the tick-free digital level (`lowLevel.min` = 85, the owner's tested value) the manager moves up to 15 dB of the attenuation into Analog Gain (0.5 dB per ALSA step, written in whole dB) and keeps the digital level at 92 (`lowLevel.target`). Steps whose total is 70 or more now play with the digital level at 85–103; below that the digital level is 15 dB higher than before (the analog stage can take no more).
- **Never louder in between.** Of the two writes, the one that lowers the level goes first; after a digital decrease the analog write waits 40 ms for the amplifier's volume ramp. Both integers are read back.
- **Few analog writes.** The split only changes when the digital level would leave 85–103, so ordinary knob turns write the digital volume only, as before. Mute and 0 write only the digital volume (0) and leave the analog stage alone.
- **No digital boost, no new clipping.** The digital volume stays at or below 0 dB (raw 103); the ceiling, soft mute, fades and the automatic-sound make-up keep working on the total. Channel gains (−9 dB) and the cuts-only EQ are untouched.
- **Startup and older states.** `output-start` (before the local player starts, also after reboot) applies the split to the saved level, also when an older version left Analog Gain at 0 dB. A hand-set Analog Gain is read as part of the total (an odd half-dB value counts as the smaller cut, so the estimate is never quieter than the real level).
- **Install and rollback** (`root-adapter.mjs`): before either is triggered, the manager puts the whole attenuation back in the digital volume (Analog Gain 0 dB), equally loud. Rollback switches only the app; this manager stays and splits again at the next start.
- **No Analog Gain control** (other hardware, unverifiable output): the controller writes only the digital volume, exactly as before.
- The manager's status carries `analogCutDb` when the split is known.

## Tests

- `tests/output-split.test.js`: parser and scale check, the same total for all 100 steps with no digital boost, a full knob sweep that is never louder than its start or end, digital-only small turns, ceiling, mute and soft mute, startup from an older state, neutral before install/rollback, a hand-set gain and the digital-only fallback.
- `npm test` (all), see the PR checks.
- Not tested on a real Pi: the split itself on the TAS5825M (only the owner's one manual test), whether an Analog Gain change while playing is audible, the 40 ms ramp wait, the system maintenance, and the exact `amixer` output of Analog Gain (the parser accepts it with and without the dB line).

## Risk

Full system maintenance has coincided with Pi resets before. The calm install steps are unchanged. Install with the original charger, with nothing playing. If ticks remain at the lowest steps (total below 70), the next step is BD modulation via the device tree (a boot setting).
