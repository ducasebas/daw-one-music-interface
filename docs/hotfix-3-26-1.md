# GUI 3.26.1 · TUNE (hotfix)

Release `2026.12.02-tune.2`, service-worker cache 97. Builds on [3.26.0](update-3-26-0.md), which the owner installed on 2 December 2026.

## Problem

After installing 3.26.0, TuneBox still showed no volume control, while volume in Music Assistant worked.

The owner's read-out (`/api/state` and `/api/rooms`):
- **In the snapshot:** `playback.volume` was `null`, without `volume_set`.
- **In the player list:** the same, selected player had volume 22 with `canVolume: true`.

3.26.0's fallback only applied when the configured local player id (`config.playerId`) matched the selected player, and on the owner's Pi it did not. A test with that configuration reproduces it: 3.26.0 returns `null`, 3.26.1 returns 22 with `volume_set`.

## Change

`server/ma-service.js`: the fallback takes the selected player from Music Assistant's own player list. It applies when that player is a single player (not a group), available, and reports a volume and `volume_set`. Groups keep their own group volume.

## Also in 3.26.1 (owner's wishes, 2 December 2026)

**Bluetooth:**
- **Cover art.** The device sends title and artist, and TuneBox asks Music Assistant for the matching track (`/api/library/artwork-for`, only while Bluetooth is the source). Only an exact title match counts, with a matching artist when the device gives one. Otherwise the Bluetooth icon stays.
- **"Playing from <device>"** above the title.
- **Hidden controls.** Mute, keep playing and track radio are hidden while Bluetooth plays; the volume takes their room.
- **Music Assistant notices hidden.** The "Music Assistant unavailable" dialog, the blocked-player notice and the group prompt do not appear while Bluetooth is the source.
- **The question mark** is centred in its button.

**Updates:** after an install and restart, TuneBox no longer offers the release that is now running. The updater's last record can still name it.

**Skin colours:**
- The busy notice that drops in from the top (for example while searching Wi-Fi networks) is drawn outside the main screen and fell back to gold. The skin variables are now also set on the page root.
- The volume limit marker and the level above it use skin colours.

**Header and motion:**
- On Now Playing, "DAW TuneBox" stays faintly visible while the menu is hidden.
- A tap anywhere in the top band brings the menu back.
- The main animations run about a quarter slower.

**Restart sorts things out itself.** The owner reported "pauzeer muziek melding maar zit al in bt": the restart was refused while Bluetooth played. Now the server first stops Bluetooth, leaves the group and pauses this TuneBox (`prepareMeasurement` with purpose `restart`). Then it asks the device manager, which still restarts only once the output is silent; the server retries for up to 24 s.

**Not fixed: the cursor.** It is still visible on the owner's Pi. The page already hides it, also over popup backdrops. The owner's read-out shows the compositor running with the invisible cursor theme (`XCURSOR_THEME=tunebox-invisible`, 74 cursors, `dsi-production`). So the visible cursor most likely comes from Chromium with the GPU on, which was the change since the cursor was last hidden. This is to be confirmed by a GPU-off test on the device.

## Light path

`server` only. `tests/runtime-integrity.test.js` compares against the published payload of 3.26.0 (`tests/fixtures/ota-3.26.0/host-payload.json`, made from the release asset), and the planner chooses no system maintenance.

## Validation

`tests/release-3-26.test.js` runs the real `LiveMusicService.refresh()` with a fake transport, for both a matching and a different configured id.
