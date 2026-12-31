# GUI 3.30.10 · LIKES

Based on published 3.30.9 (main `86d18d6`). **Deliberate system update**: three host files change (`deploy/manager/dsp.mjs`, `deploy/manager/root-adapter.mjs`, `deploy/power/pd_request.py`), so the installed planner chooses full system maintenance (`tests/runtime-integrity.test.js`). Installer text, pacing, units and the calm-install steps are unchanged.

## Why: the outage of 31 December 2026 (confirmed on the owner's Pi)

1. A charger test with an Apple charger. Automatic PD setup at startup was on; the charger did not offer the verified 20 V profile, so the startup request failed. A failed request was recorded and **never retried**, also not with the original charger, so `player_power_guard.py` kept `tunebox-player` stopped at every boot ("Verified PD setup is not ready").
2. Without its player, Music Assistant lost this TuneBox (shown only as "Music Assistant is unavailable"; the existing power banner did not show because the backend reported a plain connection failure). TuneBox paused itself (local standby, `standby.json`).
3. Bluetooth had been in use. Stopping it restores the channel gains through `dsp.set`, which refused in standby ("Exit standby before changing DSP"); lifting standby was refused while Bluetooth was active ("Switch back to Music Assistant before changing this audio setup"). Both records live in `/var/lib/daw-one-manager`, so the **deadlock survived reboots**: `daw-one-bluetooth-recover.service` failed at boot, and `tunebox-player` (`Requires=` it) failed with "Dependency failed".
4. Power off and restart stopped Bluetooth first and failed with the same message; restart also required a connected Music Assistant.

Recovered by hand on 31 December 2026: `/var/lib/daw-one-manager` copied to `/root/tunebox-backup-20261231`, `standby.json` moved aside, recover service restarted, then Sensors › Set up offered power with the original charger. The owner: "ja alles werkt weer. maar dit mag nooit meer gebeuren en afsluiten/rebooten moet altijd werken".

## What changes

- **No standby/Bluetooth deadlock** (`dsp.mjs`): in local standby a channel-gain change is written into the standby record (applied by Resume) and other controls apply at once; `dsp.set` never refuses for standby. The Bluetooth stop, the boot recovery service and the player therefore succeed while the amplifier stays silent.
- **Power off and restart always proceed** (`root-adapter.mjs`, `server/index.js`): calibration, room measurement, Spotify and Bluetooth are stopped best effort (failures are logged); restart no longer requires an idle, connected Music Assistant (both helpers stop this TuneBox's own player before systemd shuts down); the interface logs and continues past a failed pause or dim step. Remaining refusals: unsupported hardware, an update in progress, or a power action already queued.
- **PD retry** (`pd_request.py`): a cleanly failed automatic request keeps the last verified contract (`lastQualified`), and the next boot (never the same boot) requests that same fixed 20 V contract once more. An interrupted request (`requesting`/`querying`, power may have dropped) still requires manual setup. The player guard is unchanged.
- **Real cause on screen**: the power banner and the Music Assistant panel show when the player is stopped by power setup (with the reason), Music Assistant failures show their cause (server unreachable, player missing, token) and are logged once with the underlying error, Resume locally is offered whenever TuneBox is in local standby, a missing own player is reconnected once (`server/player-heal.js`, not while power setup blocks it), retry at most every 10 s.

## Tests

- `tests/release-3-30-10-chain.test.js` replays the chain against the real `dspController` and `bluetoothController` with a fake ALSA card: Bluetooth stop in standby, a boot with both records (recovery succeeds, then Resume restores −9 dB), deferred gains, and the power-action rules.
- `tests/pd_request_test.py`: retried once on the next boot with the last verified contract; never in the same boot; an interruption still blocks.
- `tests/release-3-30-10.test.js`: player heal, failure log, 10 s retry, power-blocked cause, Resume during an outage.
- Not tested on a real Pi: the system maintenance itself, the boot recovery on hardware, and a real PD retry with a charger.

## Rollback

If the new release is unhealthy after installation, the updater switches back to the previous app release by itself. A manual rollback in Updates needs a connected Music Assistant (`canUpdate`). Rollback switches the app; the refreshed manager and PD files stay. They keep the same commands and file formats, so 3.30.8 runs with them: only the refusals described above disappear.

## Risk

Full system maintenance has coincided with Pi resets before (1–2 December 2026, power dips and an old SD card that hung during large writes; TuneBox has run from a new card since 1 December). The calm install steps (CPU cap, pauses, lowest-priority extraction, dimmed screen) are unchanged. Install with the original charger, with nothing playing.
