# GUI 3.20.1 · ONE (hotfix)

Release `2026.12.01-one.2`, service-worker cache 88. Builds on [3.20.0](update-3-20-0.md).

## Observed (1 December 2026)

The owner installed 3.20.0 cleanly. The back of the cover showed no stories, even for well-known albums: Music Assistant had no album or artist descriptions for that music. The owner asked whether these could come from the Spotify API.

## Why not Spotify

The Spotify Web API offers no album descriptions or artist biographies, only names, dates, labels, popularity and genres, which the back already shows. It also needs a registered app and a key. Wikipedia has short, free introductions in Dutch and English, and needs no key.

## Change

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

## Validation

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
