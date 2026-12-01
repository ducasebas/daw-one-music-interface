# GUI 3.21.0 · RADIO

Release `2026.12.01-radio.1`, service-worker cache 89. Builds on [3.20.0](update-3-20-0.md). Two parts: track radio as a mode, and album stories from Wikipedia. Both were requested by the owner on 1 December 2026.

## Track radio

The owner asked for radio to start more smoothly, be called "Track radio", get a nicer icon and be highlighted while it is on. They wanted it to feel like a mode rather than a one-off playlist action ("zoiets als infinity mode, vooral visueel"). It should keep the current song playing and fill the queue, and make clear that track radio is running. The backend worked well.

**Starting** (`server/music-library.js` `startRadio`):
- **Keeps the song.** Radio now uses Music Assistant's `replace_next` with `radio_mode` instead of `replace`. The current song keeps playing, and only the queue after it is filled with similar songs.
- **Repeated seed.** If Music Assistant puts the seed song itself right after the current one, that copy is removed (`player_queues/delete_item`). This is checked against the queue's `current_index`.
- **Unchanged.** Volume and room guards, and the confirmation when songs are waiting, which `replace_next` would replace.

**The switch** (`src/SongRadio.jsx`):
- **One tap** starts track radio; there is no dialog any more. While it starts, the icon pulses with a spinner.
- **Waiting songs** in the queue still bring a short question first: "Replace and start track radio". The text says the current song keeps playing.
- **While on**, the footer button becomes a lit pill: a new broadcast icon with two expanding waves, plus "Track radio" on Now Playing.
- **A tap while on** shows what it is based on and that playing an album or playlist ends it. It offers "Restart from this song" and Close, and starts nothing by itself.

**Label above the title.** Now Playing shows "Track radio · from <song>". The song comes from Music Assistant's `radio_source` (new `radioSeed` in the snapshot), or else from the song it was started from here.

**Memory** (`shared/radio.js`). The memory keeps the seed. Because the current song now stays in the queue, the window after starting closes as soon as the radio has filled the queue, so an album started right after it is not mistaken for the radio.

## Hotfix: PCM measurement suspended

**Observed.** On 1 December 2026 the owner's TuneBox switched off during playback, with a flashing red LED. The PCM measurement was on, and the owner names it as the only recent difference. The owner's read-only output points to a power-on reset: the 5 V supply dipped, which the flashing red LED of a Pi 4 also signals. It was not a software hang. The measurement adds CPU load during playback, so suspending it lowers the load on a marginal supply; it does not fix the supply. Details are in the [hardware notes](hardware-next-session.md).

The owner asked to switch the measurement off entirely in 3.21.0, in case that is the problem.

**Change.**
- **`server/audio-analysis.js`.** `AudioAnalysis` takes `suspended`. While suspended:
  - the native reader (`spawn`, the only place a PCM process starts) and the analysis worker never start, whatever the saved setting says;
  - `setEnabled(true)` keeps it off;
  - `get()` reports `status:'disabled'` with `suspended:true` and no measurement.
- **`server/index.js`.**
  - Turns the suspension on unless `DAW_PCM_ANALYSIS=on`.
  - `POST /api/audio/settings` answers 409 to switching it on, after the usual token and input checks.
  - The snapshot carries `audioSuspended`, only where the real reader is installed, so the simulator and CI keep their simulated visualizer.
- **Screen.**
  - Now Playing hides the visualizer switch and treats the visualizer as off.
  - Settings → Audio greys out "Enable audio analysis", with a short note.
- **Reversible.** The saved choice in `audio-analysis.json` is kept, so the measurement can return in a later version.
- **Not affected.** The PCM reader binary stays installed. No `deploy/` files change, so the update takes the light path.
- **Side effect.** The rest-screen modes that draw live audio (VU, bars, spectrum) have no data while the measurement is suspended.

**Validation.**
- `tests/audio-analysis.test.js`:
  - with the real native reader and the setting saved as on, a suspended engine never starts a process;
  - over HTTP, switching it on gets 409 after the 403 and 400 checks, and the snapshot reports `audioSuspended`;
  - the existing pipeline test runs with `DAW_PCM_ANALYSIS=on`.
- `release-3-20.spec.js`: no visualizer switch or visualizer with `audioSuspended`.

## Album stories from Wikipedia

### Observed (1 December 2026)

The owner installed 3.20.0 cleanly. The back of the cover showed no stories, even for well-known albums: Music Assistant had no album or artist descriptions for that music. The owner asked whether these could come from the Spotify API.

### Why not Spotify

The Spotify Web API offers no album descriptions or artist biographies, only names, dates, labels, popularity and genres, which the back already shows. It also needs a registered app and a key. Wikipedia has short, free introductions in Dutch and English, and needs no key.

### Change

`wikipediaStory` in `server/music-library.js`:
1. **When it runs.** Only for the album, and only when Music Assistant has no album description. The artist always comes from Music Assistant's own metadata, which already has biographies for many artists (the owner's choice, 1 December 2026).
2. **What it sends.** Only the album name, the artist name (to find the right album) and the word "album", to `https://<lang>.wikipedia.org`: the search API (`/w/rest.php/v1/search/page`) and then the page summary (`/api/rest_v1/page/summary`). The interface language comes first (Dutch), English second.
3. **Strict matching.** A page counts only when all of these hold:
   - **Album:** the title matches the album name, after Spotify suffixes such as "- Remastered" or "(Deluxe)" are cut off; its short description, or else its excerpt, says it is an album; and it names the artist.
   - **Never used:** disambiguation pages.
4. **Limits.** The text is cut at a sentence boundary, at most 420 characters. Each request has a 6-second timeout. Offline or failing requests simply leave the story empty. Results are cached per song and language for ten minutes.
5. **Attribution.** The back names the source ("Source: Wikipedia"), as the CC BY-SA licence asks.

**Setting.** Display → Now Playing → **Album stories from Wikipedia**, on by default (`prefs.albumStories`). Off sends nothing to Wikipedia.

No `deploy/` changes, so the update takes the light path. The light-path fixture is now the installed 3.20.0 payload (`tests/fixtures/ota-3.20.0/host-payload.json`).

### Validation (album stories)

- **Unit tests** (`tests/release-3-20.test.js`):
  - Dutch first, then English fallback;
  - title, album-word and artist checks;
  - Spotify suffixes;
  - another artist's album rejected;
  - the matcher also skips non-music pages for artists (kept for later use; no artist lookup is made);
  - disambiguation and offline give nothing;
  - `about()` fills only a missing album story, never the artist, and sends nothing when switched off.
- **Browser test:** the source line on the back, the language parameter, and the setting's default.
- **Not verified:** live Wikipedia. Wikipedia is not reachable from the build environment, so the response formats are the documented ones, not observed here. The real check is on the owner's TuneBox.

### Validation (track radio)

- `tests/flow.test.js`: `replace_next` with `radio_mode`, one command; the repeated seed right after the current song is removed, any other next song is kept.
- `tests/release-3-20.test.js`: the arming window closes after the fill; an album started right after ends the mode; the seed is kept.
- **Browser tests:**
  - `flow.spec.js`: one tap, pending feedback, confirmation only with waiting songs;
  - `release-3-20.spec.js`: lit pill, label with the seed, info panel while on, through playback and reload, and off once an album replaces the queue.
- **Not verified:** `replace_next` with `radio_mode` on the owner's real Music Assistant. Music Assistant documents the option; whether it puts the seed song first is handled either way.
