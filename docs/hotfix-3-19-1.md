# GUI 3.19.1 · MOTION (hotfix)

Release `2026.11.30-motion.2`, service-worker cache 85. Builds on [3.19.0](update-3-19-0.md).

## Observed (30 November 2026)

The owner selected the Music Assistant sync group "Overal" (TuneBox and the Volumio Rivo) and switched off the Rivo's volume control in Music Assistant. The TuneBox's volume then no longer changed.

The device state showed the main control already pointed at the local player: volume 32, with `volume_set` and soft mute available.

## Cause

`server/index.js` (`playbackEvent`) still turned volume and mute into a Rooms group command (`group-volume` / `group-mute`) whenever a group was selected. That command needs every member to have volume control, so it failed with the Rivo's control off. The 3.19.0 change in `ma-service.js` was never reached.

## Change

While this TuneBox's own player is available, volume and mute events go to `music.control`, which targets the local player. Group levels stay in Rooms. Without a local player, the old group path remains.

No `deploy/` changes, so the update takes the light path.
