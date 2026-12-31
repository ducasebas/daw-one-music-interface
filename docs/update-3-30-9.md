# GUI 3.30.9 · LIKES

Based on published 3.30.8 (main `3ba29e5`). Hotfix. Light path: no `deploy/` file changes, so the installed planner keeps the host files.

## Why

On 31 December 2026, after a charger test, the owner reported "tb maakt ineens geen verbinding met music assistant". The Music Assistant web interface still opened on the Mac, and Wi-Fi and the server address were correct. Then: "kan nu zelfs niet afsluiten. exit standby before changing dsp. die melding kwam vaker … dit mag nooit nooit nooit gebeuren".

Found in the code:

- The installed manager's `dsp.set` refuses every change while the amplifier is in local standby (`Exit standby before changing DSP`). Stopping Bluetooth restores the channel gains through `dsp.set`, so in standby the stop failed, Bluetooth stayed active in `recovery-required`, and its stopped Squeezelite/TuneBox player units were not restarted. Music Assistant then no longer lists this TuneBox's player, and the backend rejects the whole connection when its own player is missing (`Configured player unavailable`). Power off, restart, install and source switches all stop Bluetooth first and failed again with the same message.
- While Music Assistant is away and TuneBox paused itself, the screen offered no Resume locally button (only after a playback fault).
- Failed Music Assistant connections were never logged, and the screen only said "Music Assistant is unavailable".
- Restart and power off stopped completely when the pause/dim preparation threw.

Whether Bluetooth was stuck on the owner's Pi is not yet confirmed (requested: `ls /var/lib/daw-one-manager/`, `systemctl is-active squeezelite tunebox-player`).

## What changes

- Every Bluetooth stop that the backend sends while local standby is active runs as: output mute (confirmed, otherwise the plain request is sent and refused as before), standby lifted, Bluetooth stop (gain restore, players restarted), standby restored, output unmuted. The amplifier gains are back at zero before the output is unmuted, so nothing becomes audible.
- Restart and power off log a failed playback or screen preparation and continue to the manager. The manager's own checks still apply.
- `LiveMusicService.failed()` logs each new failure once with its reason, code and underlying cause. The retry backoff is capped at 10 s instead of 30 s.
- New `server/player-heal.js`: when Music Assistant answers but this TuneBox's player is missing for 20 s, the backend sends the existing guarded `music-player-server` command once (amplifier at zero, refused while another source or a measurement runs), then reconnects. At most one attempt per ten minutes.
- The Music Assistant recovery panel shows the cause (server not reachable, player missing, token refused or missing, too few permissions) and offers Resume locally whenever TuneBox is in local standby.

## Not changed (needs a system update)

- The installed manager's restart check (`idle()` → `canUpdate`) requires a connected Music Assistant, so **restart without Music Assistant is still refused** ("Stop playback before restarting TuneBox"). Power off is not affected. The manager fix (restart when silent, best-effort source stops, `dsp.set` that defers gain changes into the standby record) is prepared separately; it changes host files and so takes the full system maintenance path.

## Tests

`tests/release-3-30-9.test.js` covers the player reconnection (grace period, one attempt, no loop, other failures untouched), the failure log and 10 s retry, the order of the standby-safe Bluetooth stop, the power-action preparation and the recovery panel.
