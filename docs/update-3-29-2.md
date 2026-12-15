# GUI 3.29.2 SETTINGS — larger bars, full-width swipe, smoother search, sound make-up

Candidate `2026.12.15-settings.3`, cache 119, based on installed 3.29.1 (main `2d8896f`). Light path against `tests/fixtures/ota-3.28.3`: only interface and server files outside the host payload change (`src/`, `server/index.js`, `shared/settings.js`, `shared/dsp-loudness.js`, locales, version, tests and docs).

## Request

On 15 December 2026, after installing 3.29.1, the owner asked: "Header en footer nog groter en dikkere lijnen, en swipen over de hele breedte beschikbaar maken. Welke punten stel jij verder voor? Zoeken voelt soms haperig."

Later the same day, before any push, the owner added:
- "Toetsenbord letters groter";
- "Now playing staat dubbel en te kleine tekst";
- "Die lichte visualizer moet via lichte animatie instelling gaan. En de musiclanr animatie is mooi maar moet fullscreen";
- "Verder lijkt volume nog steeds sterk af te nemen bij instellen warme klank dsp".

## Larger header and player bar, thicker lines

New `src/scale-3-29-2.css`, imported after `scale-3-29-1.css`. It applies to the wall panel only.

| Element | 3.29.1 | 3.29.2 |
|---|---|---|
| Header height | 112 px | 124 px |
| Player bar height | 178 px | 196 px |
| Header menu icons | 46 px | 50 px, labels medium weight |
| Icon line thickness (header and player bar) | 2 | 2.4 |
| Line under the header | thin | 2 px |
| Line above the player bar | 2 px | 3 px |
| Play button | 116 px, 52 px icon | 128 px, 58 px icon, 3 px ring |
| Other player-bar icons | 42 px | 48 px |
| Player-bar title / artist | 27 / 22 px | 29 / 23 px |

Every layout variant was updated: full header, collapsed header, overlay header, browse and settings. The pulls and the hide pill follow the new heights.

The header still fits the 1280 px panel exactly. The status icons and clock kept their 3.29.1 size, because larger ones pushed the page 9 px wider. On pages other than Now Playing, the transport column in the player bar is 300 px wide instead of 284 px, so the larger play button fits.

## Full-width swipe

- **Header.** The invisible top catch strip was already full width; it is now 96 px tall instead of 72 px.
- **Player bar on Now Playing.** Its pull was already full width.
- **Player bar on Settings.** This was the narrow one: in 3.29.1 the bar came back only from a 200 × 40 px pill in the centre. It is now a full-width strip, 52 px high. A tap or an upward swipe anywhere along the bottom edge brings the bar back. The settings page leaves those 52 px free, so the Save row always sits above the strip. The **Now Playing** button moved to the left end of the strip.

## Search

The search fetched only after a 250 ms pause and cancelled stale requests, so the jank was not the network. Two causes were found:

1. **Every key redrew the whole app.** Each key press updated the app-wide state, so the shell and the result grid behind the keyboard were redrawn before the next key could show. On the Pi this delayed the key feedback.
   - Fix: the search field gets a `commitDelay`, a new opt-in `KeyboardField` property. A key press now redraws only the keyboard. The page receives the text once typing pauses for 260 ms, and at once on Done, a suggestion tap, Clear or closing.
   - The request follows 40 ms later (it was 250 ms), so suggestions arrive about as fast as before.
   - Other keyboard fields (Wi-Fi, PIN and so on) are unchanged.
2. **Suggestions blinked and jumped.**
   - Dimming: on every key the old suggestions dimmed to 55 %. They now dim only when a search takes longer than 0.3 s.
   - Jumping: a "Searching…" row pushed the suggestions down. It now floats as a small label in the corner.
   - Safety is unchanged: a stale suggestion cannot be played while the new query is loading.

## Keyboard letters

The letter keys go from 26 px to 34 px, the number pad from 30 px to 38 px, Shift/Symbols/Done from 22 px to 25 px and Space from 19 px to 22 px. The key preview above a pressed key is 40 px.

## Now Playing once, and larger

The Settings overview showed **Now Playing** twice: in the heading (back link) and in the bottom-left return button added in 3.29.1. On the overview only the heading link remains. On settings pages, where the heading says "All settings", the bottom button stays. Both now use 22 px text (was 19 px), and the bottom button is 46 px high.

## Light visualizer follows Graphics

The visualizer button no longer offers the light bars as a separate fourth step. It now cycles **off → spectrum → meters**. The spectrum shows as the twelve light bars when **Settings → Graphics** is **Smooth · fewer effects** (the setting the owner calls the light animation setting), and as the 32-band spectrum with **Full effects**. The Pi 3-class "Recommended" choice resolves to Smooth.
- A stored "light" choice from 3.28.4–3.29.1 now means the spectrum view, so nobody loses the visualizer.
- The Visualizer view list in the audio settings drops the separate Light bars entry.
- The Smooth hint says it also uses the light visualizer bars.

## Retro ride full screen

The Retro ride (the moving road behind Now Playing) now fills the whole 1280 × 800 screen behind the header, song and player bar, instead of only the song area with rounded corners. The song text keeps its own dark band for contrast. The drawing size stays bounded (at most 960 pixels wide, scaled up), and it still stops during installs. The 3.29.0 note "not a separate full-screen mode" still holds: it is a background, now edge to edge.

## Volume drop with a manual Warm sound

**Cause.** 3.28.9 made up the level that *automatic* sound takes away (0–3 dB on the local amplifier, never above the saved volume limit, never while muted or at 0). A *manual* sound choice in Settings → Sound was never made up, although it also only cuts:
- **Warm:** −1 dB at 250 Hz–1 kHz, −2 dB at 1–4 kHz, −3 dB above 4 kHz. That is about 2 dB quieter (A-weighted estimate).
- **Soft:** −3 dB everywhere, so 3 dB quieter.
- **Bass or treble:** raising them lowers every other band by the same amount, because the tone stays cuts-only. That lowers the level further.

**Change.** The server now applies the same make-up to a manual sound.
- It reads the EQ the amplifier reports: once at start-up, and then from the readback that each sound change already returns. There is no polling.
- It estimates the level drop with the same A-weighted method (new `curveLevelDrop` in `shared/dsp-loudness.js`).
- When automatic sound is on, its own estimate is used, as before.
- All 3.28.9 limits stay: at most 3 dB, never above the saved volume limit, not while muted or at 0, and not during installs, room or sync measurements.
- Gains, headroom and the cuts-only EQ are unchanged.

**Owner's choice needed.** On 9 December 2026 the owner chose the make-up for automatic sound only. Extending it to manual sound is part of this candidate's approval question.

## Validation

- New `tests/browser/release-3-29-2.spec.js`:
  - the header is 124 px, the player bar 196 px and the play button 128 px;
  - icon lines are at least 2.4 and the line above the bar at least 3 px;
  - the page is no wider than the panel;
  - on Settings the pull spans the full width and is at most 56 px high, the Save row sits above it, and a swipe at the right end brings the bar back.
- New test in `touch-browse.spec.js`: typing "miles" quickly sends exactly one search, for "miles", and the field keeps the text after closing the keyboard.
- More tests in `release-3-29-2.spec.js`:
  - keyboard letters are at least 34 px;
  - Now Playing appears once on the Settings overview, at 22 px;
  - the visualizer cycles to the spectrum with Full effects and shows twelve light bars with the low-power profile.
- Updated tests:
  - header height and icons are 124 px and 50 px;
  - the Retro ride canvas now covers 1280 × 800;
  - the older visualizer tests use the new cycle, and the light-bar measurement test runs with the low-power profile.
- New unit tests:
  - `shownVisualizer`;
  - `curveLevelDrop` for flat (0 dB), Warm (equal to the warm voicing estimate, above 1 dB), Soft (3 dB) and an EQ that is switched off (0 dB).
- The existing stale-suggestion, recent-search and suggestion tests pass unchanged.
- Screenshots at 1280 × 800 were checked: My music, Now Playing, Settings overview, Audio & DSP with the bar hidden, and the keyboard.
- Results of the full Chromium suite, the offline production suite and the unit tests are in the commit report.
- Simulator only. The simulator has no amplifier EQ, so the manual make-up was checked by unit tests only; the level by ear, readability and swipe feel on the Pi are not yet confirmed.
