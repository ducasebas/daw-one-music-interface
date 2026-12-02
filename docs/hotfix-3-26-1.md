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

## Light path

`server` only. `tests/runtime-integrity.test.js` compares against the published payload of 3.26.0 (`tests/fixtures/ota-3.26.0/host-payload.json`, made from the release asset), and the planner chooses no system maintenance.

## Validation

`tests/release-3-26.test.js` runs the real `LiveMusicService.refresh()` with a fake transport, for both a matching and a different configured id.
