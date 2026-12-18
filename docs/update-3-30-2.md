# GUI 3.30.2 · LIKES

Candidate `2026.12.18-likes.4`, cache 132, based on published 3.30.1 (main `7b9479c`). Light path.

On 18 December 2026 the owner reported that the Spotify Soloist links on the phone setup page did not work and that a `.tar` file could not be uploaded.

## Changes

- **Key link.** Step 1 now opens Spotify's Soloist key page (`developer.spotify.com/dashboard/soloist`) instead of the documentation overview.
- **TuneBox downloads Spotify itself.** Step 2 offers *Let TuneBox download it*. The server fetches Spotify's official ARM64 build (`https://soloist-builds.spotifycdn.com/soloist_release_arm64.tar.gz`, the address in Spotify's own setup guide) over HTTPS into the same upload folder. The new phone-only `POST /api/sources/phone/fetch` uses the same setup capability, busy checks and 64 MiB limit as an upload. The phone then supplies only the key.
- **A plain `.tar` works.** Phones often unpack the download to `.tar`, and the file picker accepted only `.gz`/`.tgz`. The picker now also accepts `.tar`. The server (`server/spotify-archive.js`) recognises gzip or tar from the first bytes and compresses a plain tar at level 1. It refuses anything else and returns the checksum of the file the root importer verifies. The installed importer (`deploy/sources/import-soloist.py`) stays unchanged and reads only `spotify.tar.gz`. A converted tar was checked against it locally.
- **Direct file link.** The file link points at the same official archive.

No `deploy/` or host files change. The light-path fixture stays `tests/fixtures/ota-3.28.3`. The binary is still not part of TuneBox or its OTA. It comes from Spotify, chosen by the owner on the phone.

## Validation

- `npm test`: 832 pass. This includes the new `tests/spotify-archive.test.js`: gz unchanged, tar converted with the right checksum, other files refused without leftovers, fetch only from the official address.
- `tests/browser/spotify-phone-setup.spec.js`: 3 pass. A new case covers the key link, `.tar` in the picker and the TuneBox download path (`configure`, `fetch`, `install`).
- Not checked on the Pi: a real download from Spotify's server, a real install, and Spotify playback.
