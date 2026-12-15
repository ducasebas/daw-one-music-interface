# GUI 3.29.6 SETTINGS — beat looks

Candidate `2026.12.15-settings.7`, cache 123, based on 3.29.5. Light path against `tests/fixtures/ota-3.28.3`.

Only client files change: new `shared/beat-bar.js`, `shared/cover-palette.js`, `src/beat-source.js`, `src/BeatLooks.jsx` and `src/beat-looks.css`, plus `shared/retro-effects.js` and `shared/settings.js` (both not host files), `src/MusicShell.jsx`, `src/SettingsHub.jsx` and `src/VisualEffects.jsx`. Version, locales, tests and docs change too. No host file, no `deploy/ota` file and no dependency changes.

## Request

On 15 December 2026, while approving 3.29.5, the owner asked: "kunnen we nog een visualizer bedenken nu we het tempo goed hebben?" Four ideas were proposed: a pulse ring around the cover, count lights, a breathing light and a light organ. The owner answered: "Allevier en daarna pushen".

## Changes

- **Bar and phrase.** `shared/beat-bar.js` finds beat one of the bar on the locked tempo of 3.29.5.
  - Each grid beat's bass level goes to one of four slots, and older bars count for less. The loudest slot is beat one.
  - Beat one settles after two bars and only moves when another slot is clearly louder.
  - A phrase is eight bars. A seek or a new song starts counting again.
- **One beat source.** `src/beat-source.js` holds one PCM connection, the locked tempo (shared song memory with the Retro ride), the bar counter and one drawing loop. The loop runs at most 30 frames a second (20 with Smooth graphics) and pauses while a bar slides.

  The looks subscribe to it and change only transform, opacity or a class on their own elements: no React render per beat. Without the audio measurement nothing moves and no beat is invented.
- **Pulse ring.** On every beat a thin ring leaves the edge of the cover and fades. On beat one it is thicker, brighter and goes further.
- **Count lights.** Four lamps count 1-2-3-4 on the time row under the progress bar, between the two times, so they take no room of their own: beat one is larger and in the lead colour, the others in the second colour. The tempo appears beside them, or "measuring tempo…" until it is locked. They appear only while the audio measurement is live.
- **Breathing light.** A soft colour field behind Now Playing, centred on the cover, rises on every beat, more on beat one. Every eight bars it hands over to the second colour.
- **Light organ.** This is a fourth visualizer, after Spectrum and Meters in the toggle and in Settings. It has twelve round lamps in three rows: treble, middle and bass from the PCM stream. They fill with the level, and the bass row flashes on the beat, strongest on beat one.
- **Cover colours.** The two most vivid, clearly different colours of the cover set the colours (`shared/cover-palette.js`). The cover comes from the device's own `/api/artwork`, copied at 16×16. Dull or very dark/light covers fall back to the skin accent.
- **Settings.** Under Settings → Visualizer, Beat effects has three switches, on by default. The Visualizer choice includes Light organ.
- **When the looks run.** Ring, count lights and breathing light are off during the Retro ride (it has its own beat), while the Spectrum or Meters visualizer is shown, and with video, Bluetooth, Spotify Connect, screen rest or paused audio analysis. The measurement opens only after the first usable music screen (startup ready) and not offline. The frame loop runs only while the PCM measurement is live and music plays. Reduced motion keeps everything still.
- **Layout.** Now Playing keeps its own positioning; ring and glow are placed over the cover and Now Playing by script, and a shared rule that turns a bare `<i>` into a small dot is reset for the looks.

## Validation

- `tests/beat-looks.test.js` covers:
  - beat one found from the bass accent, and phrases every eight bars;
  - a jump back starts counting again;
  - the cover palette: two vivid colours, and null for dull covers;
  - defaults and normalisation.
- `tests/browser/beat-looks.spec.js` covers:
  - with a remembered tempo, the count lights show 120 BPM and count;
  - the ring, count and glow animate, and the ring lies exactly over the cover;
  - the light organ has 12 lamps with varying brightness and is the fourth toggle step;
  - the glow covers Now Playing with its margin, and the ring and glow layers fill their box;
  - without the measurement nothing animates, the organ says why, and the page runs no more frames than with the looks off;
  - nothing during the Retro ride or with the looks switched off;
  - nothing with reduced motion;
  - Settings shows the three switches and Light organ, and saving works.
- Local run before review: `npm test` 808 passed (1 skipped); full Chromium suite 441 passed. WebKit runs only in CI.
- The first full local run found eight failures, all fixed within scope: the count row added height (now on the time row), the frame loop ran without a measurement, Now Playing moved under the header (it keeps its own positioning now), and the measurement opened before the first usable screen.
- Physical feel on the panel is for the owner to confirm.
