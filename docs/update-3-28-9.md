# GUI 3.28.9 RECOVERY — bars after a start, faint pulls, one widgets background, automatic sound make-up

Candidate `2026.12.08-recovery.8`, cache 112, based on installed 3.28.8 (main `90d458b`). Light path against installed 3.28.3/3.28.8 (`tests/fixtures/ota-3.28.3`): no host or manager files change. Publication approved by the owner on 9 December 2026.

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

**Owner's decision (9 December 2026).** Three options were presented: leave it, change the voicing (a host change needing full system maintenance), or make up the level automatically. The owner chose the third: "3 lijkt me goed voor vraag 1. en vraag 2, ja push!" This lifts the rule that TuneBox never raises the volume by itself, **for this make-up only**. Channel gains (−9 dB), headroom, power limits and the cuts-only EQ stay unchanged, and no update raises a gain.

**What changes in 3.28.9 (light path).**
- `shared/dsp-loudness.js` (new, not a host file) estimates the A-weighted level drop of the active profile and strength (table above).
- `server/index.js` reads the public DSP status every 3 s. When automatic sound is on with an active profile, no error and no recovery pending, it passes the estimate to `server/output-volume.js`; otherwise 0. Nothing is checked or written while an install runs.
- `server/output-volume.js` keeps the volume shown on the wall as chosen and sets the amplifier step to that percentage plus the make-up (step for p·10^(dB/40)), clamped to 0–3 dB. It never goes above the saved volume limit (the device manager enforces the same ceiling), never wakes a muted amplifier or one at 0, and returns to the plain step when automatic sound switches off or to Reference.
- The sound setup now says how many dB the profile cuts and that TuneBox makes it up, never above the volume limit (`src/SoundWizard.jsx`, both locales).
- The voicing and the manager (`shared/automatic-dsp.js`, `deploy/manager/automatic-dsp.mjs`) are host files and stay unchanged. Because the manager ramps the cuts over a few seconds and the make-up follows within 3 s, a short dip or bump can still be heard while a profile changes.
- At the volume limit the make-up cannot be applied in full; the level is then a little lower than without automatic sound, as before.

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
- `tests/output-volume.test.js`: the make-up raises the amplifier step while the shown volume stays; it is capped at the saved limit, writes nothing while muted or at 0, and returns to the plain step.
- `tests/browser/first-start-recovery.spec.js`: the sound setup shows "down by about 1.3 dB" for Warm at 70 % and "never above your volume limit".
- `tests/browser/footer-autohide.spec.js`:
  - new: after a start both bars stay for 8 s without a touch and hide after the first touch;
  - collapsed pulls have no background or border and are faint;
  - the existing idle tests start with a first touch.
- `tests/browser/header-widgets.spec.js`: the idle test starts with a first touch.

## Not covered

- The level drop and its make-up are calculated, not measured on the Pi; listening on the device is not confirmed.
- Not tried on the physical panel.
- No hardware, gain, EQ, PD or install-flow changes.
