# GUI 3.29.5 SETTINGS — steady beat, bars first

Candidate `2026.12.15-settings.6`, cache 122, based on published 3.29.4 (main `1a48fe9`). Light path against `tests/fixtures/ota-3.28.3`. Only client files change: new `shared/tempo-lock.js`, `src/bar-priority.js` and `src/polish-3-29-5.css`, plus `shared/retro-effects.js` (not a host file), `src/VisualEffects.jsx`, `src/MusicShell.jsx` and `src/main.jsx`. Version, locales, tests and docs change too. No host file, no `deploy/ota` file and no dependency changes.

## Request

On 15 December 2026 the owner reported 3.29.4 working ("1 ja werkt / 2 ja kalm genoeg") and added: "maar de animatie verspringt steeds van bpm, bedenk of een slimme oplossing om in een keer bpm van het nummer te verkrijgen en daar vervolgens met pcm stream op te syncen. En de header en footer bedienen moet prioriteit krijgen, soms haperen ze. en de pijlen zijn niet mooi, geen geheel met de balken."

## Changes

- **One tempo per song.** Before, the Retro ride took its tempo from the median of the last eight bass-onset intervals. That value jumped with every fill, break or syncopation.

  `shared/tempo-lock.js` now collects the onsets of the first stretch of the song: at least 16 onsets over at least 8 s. It scores every tempo from 70 to 180 BPM against all onset intervals, including those two to four beats apart. It locks the tempo only when the best candidate clearly beats the strongest rival that is not a half or double of it.

  - From then on the tempo stays fixed for the song.
  - The PCM stream only pulls the phase of the beat grid, a quarter of the way to each onset within ±22 % of a beat, so the beats line up with the sound without changing the speed.
  - The tempo is remembered per song on this device (local storage, last 400 songs), so a song played again starts locked.
  - If fewer than 35 % of the last 24 onsets fall on the grid (a real tempo change, or a wrong memory), the remembered tempo is dropped and the song is measured again.

  Until the lock, the label says "measuring tempo…" and the scene follows the raw onsets as before. A pause or a seek keeps the tempo and only realigns the beat.

  Music Assistant does not supply a song tempo, so no network lookup is used.
- **Bars answer first.**
  - Routine live state updates (progress, meters, status) now render as an interruptible React transition, so a touch is handled before a shell re-render. These updates used to cost a 50–90 ms task every half second or so (measured at 4× CPU slowdown).
  - A change of track, play state, queue position or mode, or a seek (position more than 1.5 s from where it should be), still renders at once (`snapshotKey` and `positionJumped` in `src/main.jsx`), so the video and artwork switch without delay. The first full run showed that a deferred track change left the linked video out after going back a track (`sync.spec.js:61`, `youtube.spec.js:93`).
  - A tap on a bar pull sets the shell's header/footer attribute on the element at once, so the 700 ms slide starts on the compositor. The React state follows right after that frame is painted. The first review run showed that a transition here could lag on a busy machine, so the pull and the top-edge catch were still in the old state when the next drag started (`footer-autohide.spec.js:66`).
  - The Retro ride skips its canvas paints while a bar slides (760 ms).

  At 4× CPU slowdown in Chromium, a tap on a bar pull went from 75–123 ms of work with a long task to 7–47 ms with no long task.
- **Tabs that belong to the bars.** The pulls are now tabs cut from the bar lines, with the same divider colour and thickness and the same surface.
  - The header tab hangs from the header line (2 px), 32 px deep while the header is open so it stays clear of Now Playing (`release-3-29-2.spec.js:51`). Once the header is away, it hangs from the top edge of the screen, 40 px deep.
  - The player-bar tab stands on the player bar's line (3 px). Once the bar is away, it stands on the bottom edge.
  - Both travel on the bar's 700 ms curve.
  - The player bar now leaves 6 px past the screen edge instead of 48 px, so its line and the tab move together.

## Validation

- `tests/tempo-lock.test.js`:
  - one tempo per song at 92, 118, 128, 140 and 174 BPM (half or double accepted) with jitter and missing onsets;
  - half or double resolution;
  - the beat follows an 80 ms phase shift without a tempo change;
  - memory starts locked and is dropped after a tempo change to 97 BPM;
  - broken storage and the LRU limit;
  - `RetroSignal` keeps the tempo through a pause and shows no BPM before the lock.
- `tests/bar-priority.test.js`: paints pause only while a bar slides.
- `tests/browser/release-3-29-5.spec.js`:
  - the tabs line up with the bar lines, have the same colour and thickness, and sit at the screen edges when the bars are away;
  - a tap sets the hidden state synchronously, before the shell re-renders.
- Updated `release-3-29-4.spec.js` and `flow-header.spec.js` for the header tab on the header line (122 px, 0 px when away).
- Full Chromium run: 431 passed, 4 failed. Two were older tests that still expected the loose pulls (`footer-autohide.spec.js:74`, `release-3-28-12.spec.js:17`) and were updated for the tabs. The other two were the deferred track change above, now fixed; the four affected files pass (39 tests), and the two video tests pass 3 of 3 repeats.
- Physical feel on the Pi 3 panel is for the owner to confirm.
