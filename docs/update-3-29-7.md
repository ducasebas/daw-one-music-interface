# GUI 3.29.7 SETTINGS — bars of three or four, no light organ

Candidate `2026.12.16-settings.8`, cache 124, based on published 3.29.6 (main `e36928d`). Light path against `tests/fixtures/ota-3.28.3`.

Only client files change: `shared/beat-bar.js` and `shared/settings.js` (neither is a host file), `src/BeatLooks.jsx`, `src/beat-looks.css`, `src/beat-source.js`, `src/MusicShell.jsx` and `src/SettingsHub.jsx`. Version, locales, tests and docs change too. No host file, no `deploy/ota` file and no dependency changes.

## Request

After installing 3.29.6 on 16 December 2026 the owner wrote: "light organ mag weg, is heel lelijk. en de ring om de album is mooi maar de beat is niet altijd 4 wartsmaat he".

## Changes

- **Light organ removed.** The fourth visualizer, its lamps, styles and translations are gone. The visualizer toggle is off → Spectrum → Meters → off again, and Settings → Visualizer no longer offers it. A stored `organ` choice reads as off.
- **Bar length is measured.** `shared/beat-bar.js` no longer assumes four beats.
  - For bars of three and of four, every grid beat's bass level goes to one slot per beat of the bar, and older bars count for less.
  - The bar length whose loudest slot stands out most wins, after three bars. Another length takes over only when it is clearly the better fit, so a song that changes metre follows.
  - When no beat stands out (for example a kick on every beat), there is no beat one: the count is unknown and the ring, glow and count lights treat every beat alike instead of inventing a 4/4 bar.
- **Accent around the beat, in power.** A beat is placed in the bar at once from what is already known, and learned half a beat later from the bass peak between half a beat before and half a beat after it. The bass level (a dB scale) is turned back into power for this, so beat one stands out as it does to the ear instead of being squashed near the top of the scale.
- **Count lights follow the bar.** With a bar of three the fourth lamp hides; without a heard beat one no lamp is lit as "1", and the tempo still shows.

The pulse ring and the breathing light are unchanged otherwise.

## Validation

- `tests/beat-looks.test.js`: a 4/4 bar with beat one in the bass, a waltz counted in three, an even kick with no beat one, a song that moves from four to three, a seek resetting the count, and a stored light organ choice falling back to off.
- `tests/browser/beat-looks.spec.js`: with a simulated PCM kick louder on beat one, the count lights show a bar of four, and for a waltz a bar of three with the fourth lamp hidden. No light organ in the toggle or in Settings. Without the measurement nothing animates and no extra frames run.
- Whether beat one lands right on real songs is for the owner to hear on the panel.
