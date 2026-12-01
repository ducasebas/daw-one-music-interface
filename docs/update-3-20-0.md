# GUI 3.20.0 · ONE

Release `2026.12.01-one.1`, service-worker cache 87. It builds on [3.19.2](hotfix-3-19-2.md). Requested by the owner on 1 December 2026: make the interface "more of one piece", turn the cover over to show album facts, make animations a little more noticeable, and keep song radio lit until the queue changes.

## The cover turns over

On Now Playing, a tap on the cover turns it over with a 3D flip. The back shows:
- **Album:** name, year, type (album, single, EP …), label, and a short description;
- **Artist:** name and a short biography;
- genres as chips, the song's length and, when Music Assistant reports it, popularity.

The back sits on a blurred, darkened copy of the cover.

**Where the facts come from.** `GET /api/library/about?key=<mediaKey>` (`MusicLibrary.about` in `server/music-library.js`):
- reads the current queue item from Music Assistant (`player_queues/get`) and checks that it is still the song on screen;
- then reads the album and the first artist with `music/item_by_uri`.

It is read-only and needs no control token. HTML is stripped and texts are cut at a sentence boundary, at most 420 characters. Results are cached per song for ten minutes.

Without metadata, the back shows what the song itself tells, plus a short note.

**When it turns back.** The cover turns back on the next tap, for a new song, and by itself after a minute. It only turns over for Music Assistant music; the simulator's demo covers stay as they are.

## Song radio stays lit

3.19 lit the radio icon from Music Assistant's `radio_source`, which Music Assistant does not always keep after filling the queue. The owner saw the highlight disappear.

Now the frontend remembers a radio started on this TuneBox (`shared/radio.js`):
- **Staying on.** The highlight stays while the queue window keeps sharing an item with the previous one, so it rolls along as songs play and the radio adds more.
- **Turning off.** It goes off once the queue is replaced: no item in common, or another room selected.
- **The radio's own replacement.** In the first 20 seconds after starting, the radio's own queue replacement counts as the radio.
- **Persistence.** The memory is shared by every radio button and survives page changes and reloads (`localStorage`, wrapped in try/catch).

Music Assistant's own flag still turns it on.

## The keyboard belongs to the screen

The search keyboard was an opaque panel with fixed colours, so its style jumped away from the skin. Now:
- it lies over the current screen with a live blur (`backdrop-filter`);
- the current cover, strongly blurred, tints it, through a new `--now-art` variable on the shell;
- the keys, suggestions and entry field use the skin's tokens (`--background`, `--surface`, `--text`, `--accent`, `--radius`), and are semi-transparent.

The Pi 3 profile keeps a solid panel without blur.

## Small points

- **Video switch.** It is an icon, like the visualizer and share switches beside it. Its state stays in the accessible label and tooltip.
- **Scrollbars during animations.** The list and tile cascade from 3.19 moved items down, and the moving items stuck out of their list for a moment. This briefly added a scrollbar and made `gui2.spec.js` fail locally. Tiles now scale in (`tb-tile-in`), which never sticks out.

## Installing while a group plays

The owner tapped Install with music playing in "Overal" and missed the confirmation. That confirmation was a block inside the settings page, possibly below the visible area.

It is now a full popup in the shared sheet style (`src/InstallUpdate.jsx`, `Sheet` with `role="alertdialog"`):
- the rooms that will pause, as large chips;
- the note that queues and volumes stay unchanged;
- **Cancel** and **Pause rooms and install**.

The server side is unchanged: the room revision is still checked, and a changed group still needs a new confirmation.

## Channel check after publication

The last step of "Publish signed preview" failed for 3.18.1 and 3.19.2, although the releases were valid: GitHub's anonymous release list lagged behind.

`deploy/ota/check-channel.mjs` (publisher-only, never installed on the device) now uses `confirmChannel`:
1. **Authenticated check (hard).** With the workflow token, the fresh release list must select the signed release within a minute, through the same selector the devices use. If it does not, the step fails as before.
2. **Anonymous check (patient).** The list the devices read then gets two hours: 25 attempts, 5 minutes apart.
3. **Result.** When the anonymous list shows the release, the step passes. When it still lags after two hours, the step passes with a warning that says so, because the release itself is verified.

The step's timeout is 150 minutes. Without a token, the anonymous list must pass within a minute, as before.

## Motion, a little more noticeable

- Larger offsets: page 22 px, rise 40 px, header drop 26 px.
- Covers grow in from 84 %. Rest settles from 107 %.
- Dialogs pop from 90 %.
- Durations are 15–20 % longer, and the cascade steps are 40 ms.
- A new cover after a track change settles in.
- Now Playing widgets only fade in, so their size and position never move while they appear.

The Animations switch, the Pi 3 profile and reduced motion still turn all of it off; the flip is then instant.

## Light path

There are no `deploy/` changes, so the update takes the light path. The fixture is still `tests/fixtures/ota-3.19.2/host-payload.json`.

## Validation

- **Unit tests** (`tests/release-3-20.test.js`):
  - the radio memory: rolling, replacement, arming window, other room, Music Assistant's flag;
  - `aboutFacts` cleaning and limits;
  - `about()`: current song only, cache, read-only commands.
- **Browser tests** (`tests/browser/release-3-20.spec.js`):
  - flip with facts;
  - the fallback without facts;
  - radio staying lit through the radio's own replacement, playback and a reload, and going off when an album replaces the queue;
  - the keyboard's blur and translucent skin background.
- **Existing browser tests** (`manual-update.spec.js`): the group confirmation, now a popup.
- **Channel check** (`tests/ota-releases.test.js`):
  - an authenticated failure fails;
  - an anonymous lag is reported after 25 attempts;
  - a late anonymous refresh passes;
  - without a token, a failure fails.
