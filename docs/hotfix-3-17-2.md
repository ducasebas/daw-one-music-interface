# GUI 3.17.2 · DURABLE UPDATE: scope

Release `2026.11.28-durable.1`, service-worker cache 75, on top of GUI 3.17.1 (PD UPGRADE, `cb64fc3`). It was built after the owner's Pi failed to start the app on 28 November 2026. The owner asked for a fix that prevents this ("Ja graag"). Publishing needs the owner's separate approval (see `AGENTS.md`).

## What happened on the owner's Pi (owner's read-only output, 28 November 2026)

- 3.17.1 installed at 16:08 and passed the updater's health check; the status file reported `up-to-date`.
- Later the Pi lost power without shutting down; the journal reported "corrupted or uncleanly shut down".
- `node_modules/express/package.json` and `deployment-ota.json` in the release slot were then **0 bytes**. The app failed with `ERR_INVALID_PACKAGE_CONFIG` and restarted in a loop.
- The SD card reported no I/O errors; it is an 8 GB card at 86 % use.

Empty files after a power cut are expected ext4 behaviour for data that is still waiting to be written. The updater wrote `node_modules` (via `npm ci`) and `deployment-ota.json` without forcing them to the card.

Repaired by hand on the device: the signed files were checked against the release manifest, `node_modules` was rebuilt with the updater's own `npm ci` command, `deployment-ota.json` was rewritten, and `sync` was run. After that `/api/health` reported `ok: true`, release `2026.11.28-pd-upgrade.1` and the correct `deploymentCommit`.

## Changes

| Measure | Change |
|---|---|
| Flush before "done" | `update.mjs` runs `sync` after `npm ci`, the helper copies and `deployment-ota.json`, before activation. It runs `sync` again before reporting `installed`. |
| Check before every app start | New `deploy/ota/runtime-integrity.mjs` and `repair-runtime.mjs`. A `daw-one.service` drop-in (`runtime-integrity.conf`, installed by `install-ota.sh`) runs them as root before each start. It checks: <br>• every signed file listed in `release-manifest.json` is present with its signed hash (files that appear later, such as `__pycache__`, are tolerated);<br>• `deployment-ota.json` names a commit;<br>• every runtime package in `package-lock.json` has a readable, non-empty `package.json`. |
| Repair what can be rebuilt | Damaged `node_modules` are rebuilt with the same unprivileged `npm ci` as the updater (`prepareRuntime`) and flushed. `deployment-ota.json` is rewritten from the updater's `installed.json` when that names this slot. |
| Otherwise, start the previous version | When signed files are damaged, or a repair does not hold, and the previous release slot passes the same check, TuneBox switches to it. It records the switch in `installed.json` (`recoveredFrom`), so the updater offers the newer release again. With no intact previous release it changes nothing and logs it. |
| Never in the way | The check skips while an update holds the update lock, verifies the updater's own file checksums first, and never blocks the start (a failure is ignored). The drop-in allows 6 minutes for the start, for an `npm ci` on a slow card. |

## Validation (local)

- `tests/runtime-integrity.test.js` simulates the owner's case (an empty `express/package.json` and an empty `deployment-ota.json` are repaired and flushed). It also covers a rollback with damaged signed files and the `installed.json` record, an unrepairable slot with no previous release, tolerance of `__pycache__`, and the `sync` order and unit wiring.
- `npm run check`, `pytest`.

Not observed on the Pi: a real power cut during or after an update. Not observed either: the duration of an `npm ci` repair on the owner's card at boot.

## Host-helper refresh and advice

The drop-in and the new updater files reach the Pi with `sudo bash /opt/daw-one/deploy/update-appliance.sh --apply`, or automatically on later OTAs when appliance updates are on.

Hardware advice, not covered by software: use a larger, better SD card (32 GB or more, A1/A2) and avoid cutting power without a shutdown.
