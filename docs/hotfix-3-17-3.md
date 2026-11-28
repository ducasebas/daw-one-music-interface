# GUI 3.17.3 · SAFE TOOLS: scope

Release `2026.11.28-safe-tools.1`, service-worker cache 76, on top of GUI 3.17.2 (DURABLE UPDATE, `5ba506c`). The owner asked for it on 28 November 2026 ("Ja bouw de veilige updater .3. Push daarna"); that message also approves publication.

## What happened with 3.17.2 (owner's read-only output, 28 November 2026)

- With appliance updates on, the installed 3.17.1 updater compared the 3.17.2 host files with its own and chose **full system maintenance**. Its maintenance planner only allows the light update-tools refresh when every changed host file is an existing updater file. 3.17.2 added two new updater files (`runtime-integrity.mjs`, `repair-runtime.mjs`) and a unit drop-in in `install-ota.sh`.
- During full maintenance, at the "Updating system settings" (network) step, the Pi reset without a clean shutdown (`journalctl -b -1` ended abruptly after a daemon-reload). After the reboot 3.17.1 ran normally (health OK), and `maintenance.json` reported `interrupted` with failed step `network`.
- Steps in that run: browser and display finished; network was interrupted; manager, updater and measurement never started. The installed updater and manager files are therefore still the 3.17.1 files. The display controller installed from 3.17.2 is identical to 3.17.1.

The cause of the reset itself is still unknown (see `AGENTS.md`: do not provoke it).

## Changes

| Measure | Change |
|---|---|
| Light path only | The integrity check and repair move into the existing updater file `deploy/ota/verify-tree.mjs`. `update.mjs` calls them. `runtime-integrity.mjs`, `repair-runtime.mjs` and the `daw-one.service` drop-in are removed, and `deploy/install-ota.sh` is back to the 3.17.1 text. Against the published 3.17.1 host files, only `deploy/ota/update.mjs` and `deploy/ota/verify-tree.mjs` change. The installed planner therefore chooses `update-tools`: it replaces the updater files, checks them and records "complete", with no browser, display, network, daemon-reload or manager steps. |
| When the check runs | Every updater run (5 minutes after boot, then every 15 minutes), after a pending activation journal has been handled and before anything else. Same checks as 3.17.2: signed files against `release-manifest.json` (later files such as `__pycache__` are tolerated), `deployment-ota.json`, and every runtime `package.json` from `package-lock.json`. Optional and dev-optional packages are ignored. |
| Repair | The same as in 3.17.2: rebuild `node_modules` with the updater's unprivileged `npm ci` and flush; rewrite `deployment-ota.json` from `installed.json`; otherwise switch to an intact previous slot and record `recoveredFrom`. After a repair or switch the updater restarts `daw-one.service` (after `reset-failed`) and ends that run. Its next run handles updates. A failed check never stops the updater. |
| Flush | Kept from 3.17.2: `sync` before activation and before reporting `installed`. |

Difference from 3.17.2: the check no longer runs before *every* app start. After a power cut that empties files, the app can restart in a loop for up to about five minutes after boot, until the updater's first run repairs it.

## The owner's state and how 3.17.3 arrives

`maintenance.json` still says `interrupted`. Because of this, the automatic timer run (`auto` with appliance updates on) stops with "System maintenance was interrupted" and installs nothing. A **manual** install from the screen continues: Settings → Updates → Check for updates → Install update. The installed 3.17.1 planner then chooses update-tools. It verifies the installed 3.17.1 files (unchanged, see above), replaces only the updater files and records maintenance as `complete`. That clears the interrupted state.

Do not run `update-appliance.sh` by hand. That is the full maintenance during which the reset happened.

## Validation (local)

- `tests/runtime-integrity.test.js`:
  - the owner's empty-file repair, rollback and unrepairable cases, and `__pycache__` tolerance;
  - the order of `sync`, the repair call and the maintenance check in `update.mjs`;
  - a new test that compares the current host payload with the **published 3.17.1 payload** (`tests/fixtures/ota-3.17.1/host-payload.json`, taken from the signed 3.17.1 archive) and requires `update-tools` with only `update.mjs` and `verify-tree.mjs` changed.
- The same planner on the published 3.17.1 and 3.17.2 archives gives `system`, with the two new files, `install-ota.sh` and `update.mjs`. That reproduces the cause.
- `npm run check`, `pytest`, and the plan on the built 3.17.3 bundle against the 3.17.1 archive. Results are in the release history.

Not observed on the Pi: the update-tools refresh on the owner's device, a power cut during or after it, or the duration of an `npm ci` repair at boot.
