# GUI 3.28.9 RECOVERY — bars after a start, faint pulls, one widgets background, the automatic sound dip

Candidate `2026.12.08-recovery.8`, cache 112, based on installed 3.28.8 (main `90d458b`). Light path against installed 3.28.3/3.28.8 (`tests/fixtures/ota-3.28.3`): no host or manager files change.

## Request

On 8 December 2026, after installing 3.28.8, the owner asked:

> "Bij automatische dsp activatie lijkt het alsof volume inzakt, debug dat. Als de tb boot houd header en footer in zicht. Maak de pijlen omhoog transparant na inklappen. Achtergrond met widgets loopt niet door achter header en footer."

## Automatic sound makes music quieter: diagnosis

**Cause.** Automatic sound (genre voicing) only turns equalizer bands down, never up. This is by design, so an update can never raise a level (see AGENTS.md: no automatic gain increases). The voicing comes from `voicingCut` in `shared/automatic-dsp.js`:
- cuts of 0 to −3 dB, scaled by the voicing strength;
- the default strength is 70 %, which rounds to −1 or −2 dB per band;
- Warm and Bass focus cut everything above 180–250 Hz, including 1–4 kHz, where hearing is most sensitive.

The result is a lower overall level. Estimate for pink-noise-like music, A-weighted across the 15 bands:

| Profile | 40 % | 70 % (default) | 100 % |
|---|---|---|---|
| Warm | −0.8 dB | −1.3 dB | −2.2 dB |
| Bass focus | −1.0 dB | −1.8 dB | −2.8 dB |
| Vocal clarity | −0.2 dB | −0.2 dB | −0.4 dB |
| Reference | 0 | 0 | 0 |

**When it is heard.** The manager ramps the cuts in 1 dB steps 0.6 s apart and switches the equalizer on last. On a track change with a different genre the profile can change too, so the level can differ per song.

**Not measured on the device.** The numbers are calculated, not measured. It is also not known whether switching on the Louder equalizer block itself changes the level.

**What changes in 3.28.9 (light path).** The sound setup now says how much quieter the chosen profile and strength are, and that TuneBox never raises the volume to make up for it (`src/dsp-loudness.js`, `src/SoundWizard.jsx`, both locales). The sound itself is unchanged.

**Not changed, because it needs the owner's decision.**
- The voicing (`shared/automatic-dsp.js`) and the manager (`deploy/manager/automatic-dsp.mjs`) are host files. Making the voicing loudness-neutral (for example cutting only the treble for Warm) would require full system maintenance.
- Making up the difference by raising the volume automatically would break the rule that no update raises a level by itself.
- Lowering the default strength changes the sound for everyone. The owner can lower it now in the sound setup.

## Menu bar and player bar stay after a start

`src/MusicShell.jsx`.

- After TuneBox starts (or the page reloads), the header and footer on Now Playing stay on screen until the first touch anywhere.
- From that touch on, the idle times apply as before: header 6 s, footer as set in Settings → Display, and nothing hides while a finger is down.
- Tapping a pull still hides a bar at once.

## Faint pulls after collapsing

`src/polish-3-28-9.css`.

- Once a bar has slid away, its pull is a faint chevron at 55 % opacity: no pill, border or shadow, with a soft drop shadow so it stays readable on light artwork.
- The touch area is unchanged.
- While pressed it lights up in the accent colour.
- The pull under a visible header keeps its pill.

## One background with widgets

`src/polish-3-28-9.css`.

The widget strip on Now Playing had its own darker band. It stopped at the side margins and above the player bar, so the background seemed to break off. The strip is now see-through, and one backdrop runs from the top edge behind the menu bar, the cover and the widgets, down behind the player bar.

## Tests

- New `tests/dsp-loudness.test.js`: estimates per profile and strength, 0 for Reference, invalid input gives `null`.
- `tests/browser/first-start-recovery.spec.js`: the sound setup shows "about 1.3 dB quieter" for Warm at 70 %.
- `tests/browser/footer-autohide.spec.js`:
  - new: after a start both bars stay for 8 s without a touch and hide after the first touch;
  - collapsed pulls have no background or border and are faint;
  - the existing idle tests start with a first touch.
- `tests/browser/header-widgets.spec.js`: the idle test starts with a first touch.

## Not covered

- The level drop is calculated, not measured on the Pi.
- Not tried on the physical panel.
- No hardware, gain, EQ, PD or install-flow changes.
