# GUI 3.19.0 · MOTION

Release `2026.11.30-motion.1`, service-worker cache 84. It builds on [3.18.1](hotfix-3-18-1.md) and includes its amplifier restore. Requested by the owner on 30 November 2026.

## Volume and mute belong to this box

The owner asked: "Mute must be local; in a group it does not work now. Volume must always be for the box itself."

- **Cause.** With a group selected, the main volume and mute controlled the whole group. Mute was offered only when every output could mute. The Volumio Rivo cannot, so mute disappeared in a group.
- **Change** (`server/ma-service.js`). While this TuneBox's own Music Assistant player is available, the main volume and mute always control that player, also when a group or another room is selected. The screen shows that player's level and mute state.
- **Unchanged.**
  - Group and other-room levels stay in Rooms.
  - Without a local player, the selected room is used as before.
  - The saved ceiling still applies.

## Song radio stays lit

The radio footer icon keeps the accent while radio mode is on. It reads Music Assistant's queue `radio_source`. When an older version does not report that, a radio started on this TuneBox counts until the queue changes.

## Visualizer switch

The visualizer switch shows its icon only. The accent shows that a visualizer is on, and the mode stays in the accessible label and tooltip.

## Share

The share button sits beside the visualizer switch on Now Playing.

**What guests see.** A QR code for one of two targets:
- the current song: its Spotify track link, or a Spotify search for songs from other sources;
- the owner's Spotify playlist, when one is set.

**What the dialog shows.** The music leads; there is little text:
- for the song: the cover, title, artist, album and genres;
- for the playlist: its name and track count, the most frequent artists, the first three songs and its genres. These come from Music Assistant (`music/item_by_uri`, `music/playlists/playlist_tracks`), read-only and cached for ten minutes. The dialog degrades to the name alone when Music Assistant cannot read the playlist;
- the owner's message.

**Settings.** Playback → Sharing holds the message (up to 160 characters) and the playlist link (validated to `open.spotify.com/playlist/…`).

Discount codes are planned for later; this release has only the message.

## Motion

Short entrances between the most used screens. They use only opacity and transform, so the now-enabled GPU composites them.

**What moves:**
- **Page changes:** content area, with direction kept.
- **Lists and tiles:** a short cascade.
- **Dialogs:** a pop over a fading backdrop.
- **Rest:** the rest view settles in.
- **Waking from rest into Now Playing:** the cover grows in, the title rises, the controls and footer follow, and the header drops in. This plays once, for 1.1 s.

**Switching it off.** Display → Now Playing → **Animations** turns all motion off. It is also off for the Pi 3 profile and when the system asks for reduced motion.

## Gentle installs by default

The owner asked that the measures from 30 November should apply automatically, so they do not have to be set up again. From the install after 3.19.0 on, the updater applies them itself:
- **Writeback.** From the start of the download, writeback is limited (`vm.dirty_background_bytes` 1 MiB, `vm.dirty_bytes` 4 MiB) with `calmWrites()` in `deploy/ota/verify-tree.mjs`. The CPU cap now starts there too, instead of at "preparing". Both are restored after the screen restart, or when the run ends for any reason.
- **Stale slots.** Release slots that are neither active, previous nor the candidate are removed before the eight-slot check. Interrupted attempts can no longer block an install with "Release storage full".

The installed 3.18.0 updater still performs the install of 3.19.0 itself, so this install needs the writeback setting once by hand.

Only `deploy/ota/update.mjs` and `deploy/ota/verify-tree.mjs` change. The light-path test against the installed 3.18.0 payload gives `update-tools`.

## Validation

- Unit tests: local volume in a group; Spotify link extraction; search fallback; playlist and message validation; settings defaults.
- Browser tests, all new:
  - `share.spec.js`: song and playlist QR, preview and message; icon-only visualizer; radio highlight;
  - `motion.spec.js`: page, rest and wake animations, and the switch.
