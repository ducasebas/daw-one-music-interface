# GUI 3.28.3 · RECOVERY (hotfix)

Release `2026.12.07-recovery.2`, service-worker cache 106. Builds on 3.28.2.

## Owner's report, 7 December 2026

The local volume sounded muted. Read-out:
- local master 46 %, raw 70, so −33 dB;
- channel gains −9 dB;
- limit 100 %, not muted.

So nothing was muted. The 3.27.1 master scale is linear in dB: 0–100 % maps to −60…0 dB, about 0.6 dB per percent. Normal listening therefore only starts above about 75 %. Codex had also found that the saved tone (Bass +3) no longer matched the EQ read back from the amplifier (Bass 0).

## Changes

**Natural volume scale** (`shared/volume-curve.js`, `server/output-volume.js`):
- The wall percentage follows an audio taper, 40·log10(p/100) dB: 50 % ≈ −12 dB, 25 % ≈ −24 dB, 100 % = 0 dB, with the −60 dB floor.
- The server translates to the device manager's unchanged linear step, so no manager or host file changes (light path).
- **No level change on update:** the manager keeps its stored step and only the shown percentage changes. The owner's −33 dB shows as about 15 %.
- A one-percent press near the top always moves one amplifier step.
- The saved ceiling stays in amplifier steps, as the manager enforces it, and is shown on the new scale (100 stays 100). The unconfigured default of 40 steps (≈ −36 dB, unchanged in loudness) therefore shows as 13 %.
- The safe drag level stays 60 %. On the natural scale that is ≈ −9 dB instead of the old ≈ −24 dB, so a free drag reaches further than before; above it the volume still moves step by step. The current level does not change on update. A saved choice is kept.

**Tone read-back** (`src/sound-readback.js`, `SettingsHub`, `SimpleSound`):
- The simple tone controls start from the EQ the amplifier reports.
- A saved tone that no longer matches is replaced by the closest tone that produces exactly the read-back bands, so an old Bass +3 is never re-applied.
- An EQ shaped under Advanced is shown as such, and nothing is applied until a tone is chosen.
- Channel gains are never part of this.

**Album facts preloaded** (`src/AlbumBack.jsx`):
- About 6 s after a song appears, the facts are fetched quietly, only while the screen is visible.
- Turning the cover then shows them at once.
- A small memory keeps the last 24 songs.

## Not changed

- No gain, headroom, power limit or manager file changed. `shared/volume.js` and `shared/dsp-settings.js` are manager dependencies and stay untouched.
- The installed amplifier level stays as it is.

## Validation

- `tests/volume-curve.test.js`: the scale, no level change on update, one-percent steps near the top, the ceiling.
- `tests/sound-readback.test.js`: matched, the owner's +3/0 case, a custom EQ, gains ignored.
- `tests/browser/release-3-20.spec.js`: preloaded album facts.
- `tests/browser/release-3-26.spec.js`: tone read-back.
- Unit tests: 754 pass locally. The light-path check passes.
