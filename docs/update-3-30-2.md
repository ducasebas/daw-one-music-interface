# GUI 3.30.2 · LIKES

Candidate `2026.12.18-likes.4`, cache 132, based on published 3.30.1 (main `7b9479c`). Light path. Approved on 18 December 2026 (see the release history).

On 18 December 2026 the owner reported that the Spotify Soloist links on the phone setup page did not work and that a `.tar` file could not be uploaded. Asked whether 3.30.2 could be pushed, the owner answered "Ja voeg al je suggesties toe". That adds the phone-remote gaps listed after 3.30.1: rooms/Play along, library browsing, queue editing, crossfade/sound settings and the visualizer.

## Phone remote

- **Rooms (owner phones).** Now Playing shows a Rooms card. It offers **Play along** with each playing room TuneBox can join, or **Leave group** while it plays along. `POST /api/remote/rooms` computes the candidates on the server with the same rules as TuneBox's own Play along (`remoteRooms`, built on `startupJoinTargets`). It stops TuneBox's own music first only when that is the only thing in the way (`stopOwn`), requires the local volume to be within its limit and the current room revision, and uses the existing confirmed `join`/`leave` room actions. Guests see the card greyed.
- **Queue.** Waiting songs have **Play** and **Remove** buttons. `POST /api/remote/queue` plays one now for any paired phone, like skipping; removing is for owner phones only. It goes through the existing `queue-select`/`queue-remove` events with the control target, only with Music Assistant, and only for songs in the phone's queue window. The phone's queue now carries Music Assistant queue item ids.
- **Library.** The Search tab gets **Browse** with Playlists, Albums, Artists, Radio and Favourites. Albums, artists and playlists open. `GET /api/remote/browse` is read-only (12 per page). Playing uses the existing `/api/remote/play`, including its queue-replace question.
- **TuneBox look and crossfade (owner phones).** More shows the sound visualizer (Off, Lights, Meters, Spectrum), Retro ride on/off and Crossfade on/off with −/+ seconds. `POST /api/remote/look` saves only `visualizer` and `nowPlayingEffects` through the normal preferences path. `GET/POST /api/remote/crossfade` read and save Music Assistant's own crossfade exactly as TuneBox's Playback page does. Guests see these greyed, and the server answers `owner-only`.
- **Sound/EQ stays on TuneBox.** The phone says so. Tone presets change the amplifier's DSP through the verified, headroom-protected path on the panel, and the amplifier rules (gains −9 dB, cuts only) argue against a second remote path.

## Spotify setup

- **Key link.** Step 1 now opens Spotify's Soloist key page (`developer.spotify.com/dashboard/soloist`) instead of the documentation overview.
- **TuneBox downloads Spotify itself.** Step 2 offers *Let TuneBox download it*. The server fetches Spotify's official ARM64 build (`https://soloist-builds.spotifycdn.com/soloist_release_arm64.tar.gz`, the address in Spotify's own setup guide) over HTTPS into the same upload folder. The new phone-only `POST /api/sources/phone/fetch` uses the same setup capability, busy checks and 64 MiB limit as an upload. The phone then supplies only the key.
- **A plain `.tar` works.** Phones often unpack the download to `.tar`, and the file picker accepted only `.gz`/`.tgz`. The picker now also accepts `.tar`. The server (`server/spotify-archive.js`) recognises gzip or tar from the first bytes and compresses a plain tar at level 1. It refuses anything else and returns the checksum of the file the root importer verifies. The installed importer (`deploy/sources/import-soloist.py`) stays unchanged and reads only `spotify.tar.gz`. A converted tar was checked against it locally.
- **Direct file link.** The file link points at the same official archive.

No `deploy/` or host files change. The light-path fixture stays `tests/fixtures/ota-3.28.3`. The binary is still not part of TuneBox or its OTA. It comes from Spotify, chosen by the owner on the phone.

## Validation

- `npm test`: 833 pass. New are `remoteRooms` and the view (queue ids, look, rooms, Bluetooth/Spotify without rooms), and the HTTP checks: guests get `owner-only` for rooms, look, crossfade and queue removal, an owner's look reaches the wall preferences, and invalid looks are refused. The suite This includes the new `tests/spotify-archive.test.js`: gz unchanged, tar converted with the right checksum, other files refused without leftovers, fetch only from the official address.
- `tests/browser/spotify-phone-setup.spec.js`: 3 pass. A new case covers the key link, `.tar` in the picker and the TuneBox download path (`configure`, `fetch`, `install`).
- `tests/browser/release-3-30-2.spec.js`: 2 pass. The owner phone joins and leaves a room, plays and removes a waiting song, browses into a playlist and plays from it, and changes the visualizer, Retro ride and crossfade. On a guest phone the rooms, removing and look controls are disabled while playing a waiting song works. `release-3-30-1.spec.js` was adjusted for the extra switches.
- Not checked on the Pi or the owner's Music Assistant: a real download from Spotify's server, a real install and Spotify playback, a real join/leave from the phone, queue edits and crossfade on the owner's Music Assistant.
