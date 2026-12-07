# GUI 3.28.4 RECOVERY — skip, motion, cleaner Now Playing, light bars, Spotify phone setup

Candidate `2026.12.07-recovery.3`, cache 107, based on published 3.28.3 (main `8b24780`). Requested by the owner on 7 December 2026 ("Maak de telefoonpagina eenvoudiger"; later the same day: footer animations, a lighter sound measurement, a cleaner Now Playing and the skip flashback). Light path against installed 3.28.3 (`tests/fixtures/ota-3.28.3`).

## Skip without flashback

`shared/skip-hold.js`, `MusicShell`:
- After a skip, Music Assistant sometimes briefly reports the previous track again. The settle time is now 6 s (was 2.5 s).
- The old track is recognised by id or by title and artist, because a stale report can carry other album or artwork fields.
- The same guard now starts on every track change, also when the skip came from the remote, a button or Music Assistant.
- A genuinely new track is shown at once. After the settle time the live state wins again.
- Test: `skip-calm.spec.js` reproduces the flashback on the old code and passes with the fix.

## Footer motion

`src/footer-flip.js`:
- Between the full Now Playing footer and the compact footer, the buttons glide to their new place (FLIP, transform and opacity only).
- The Now Playing button rises in.
- Also: the play/pause icon turns over, the small footer cover settles in after a track change, and footer messages slide in.
- None of this runs with Animations off, the Pi 3 profile or reduced motion.

## Cleaner Now Playing

`now-playing-clean.css`:
- Source and track radio form one quiet line of soft chips above the title ("Music Assistant ›" instead of a bordered "MUSIC ASSISTANT · Change source").
- Without a visualizer or video, the action buttons line up under the seek bar and the title gets the full width.

## Light bars visualizer

- A new first choice of the visualizer button (off → light bars → spectrum → meters): twelve plain bars that only scale, updated about 15 times a second.
- For light bars the server analyses at most ten times a second instead of every packet (about 30).
- Measured here, not on the Pi:
  - analysis CPU about 2.2 % → 0.8 % of one x86 core;
  - Chromium main thread busy 20 % (spectrum) → 11.6 %, with layout and style work roughly halved.
- **Not measured: power on the Pi.** The PCM measurement stays suspended on the owner's Pi since 3.21.0 (only `DAW_PCM_ANALYSIS=on` lifts it), so whether this stays within the HAT's 5 V buck at full brightness is not tested. That needs the owner's decision and an INA228 log; see below.

### Suggested power check (owner's decision; not performed)

Power budget from the owner (7 December 2026): the HAT's 5 V buck is rated 3 A including the display's 600 mA. Because of heat, the owner prefers to stay around 2 A. The 30 November INA228 log peaked at 7.9 W at the 20 V input during an install. That is an input figure: it does not give the 5 V current directly. Any re-enabled measurement should be judged against the 2 A preference.


1. Full brightness, music playing, the measurement still suspended: log INA228 power for 10 minutes as the baseline.
2. Only if the owner chooses to lift the suspension: the same with light bars on, then with the spectrum.
3. Compare peak and average watts and watch for undervoltage flags.
4. Stop at the first undervoltage or reset sign.

The known power history (resets during playback, the warm buck capacitor) argues for doing this deliberately and only with the owner present.

## Spotify phone setup

The QR phone page (`public/spotify-setup.*`) is now three short steps, one per screen, with a progress bar:

1. **Your Spotify key**: a button to Spotify's page, a paste field and, where the browser allows it, a Paste button.
2. **Spotify's download**: a button to the official download and one large file picker that shows the chosen name.
3. **Install**: one clearly labelled button ("Install Spotify on TuneBox"). The speaker name (default TuneBox) is folded away.

A finish screen says what to do next: open Spotify, tap the speaker icon, choose TuneBox. It also says that the volume starts at zero. The page follows the phone's language (Dutch or English).

Unchanged:
- the setup API calls and their order (`configure` → `upload` → `install`), with `confirmed: true`;
- the 15-minute single-use link;
- the key is cleared from the page after saving;
- all server-side archive checks;
- no host or manager files change (light path).

## Not possible with this approach

Spotify's official Soloist route needs a personal key and an owner-downloaded archive that expires after 90 days. A pure "scan QR, log in with Spotify" setup is not offered for this. The alternative, an open-source Spotify Connect receiver that appears in the Spotify app without a key, is a separate decision. It needs a system update and is not part of this candidate.

## Validation

- `tests/browser/spotify-phone-setup.spec.js`: a Dutch phone walks through all steps with the same calls, and the expired-link and already-installed states are covered.
- `standalone-sources.spec.js` still passes.
- `npm test` passes.
- Not tried with a real Spotify account or on the Pi.
