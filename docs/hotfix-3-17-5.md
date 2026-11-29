# GUI 3.17.5 · RESTART FIX: scope

Release `2026.11.29-restart-fix.1`, service-worker cache 78, on top of GUI 3.17.4 (PRESS, `c3f4b6f`). On 29 November 2026 the owner asked how this would be fixed from now on ("hoe gaan we dit nou voortaan fixen??"). Publishing needs the owner's separate approval (see `AGENTS.md`).

## What happened (owner's read-only output, 29 November 2026)

1. The 3.17.4 install with appliance updates on ran the light update-tools refresh, which completed with no reset. It then stopped with `Invalid restart candidate` and showed "Update incomplete". The app stayed on 3.17.1.
2. Cause: `scheduleReboot` in `post-update.mjs` reads `release-manifest.json` through a reader meant for small state files, which returns nothing above 4 KB. A published manifest is about 63 KB, so every candidate was rejected. The bug has been latent since 3.16.6. It did not show while appliance updates were temporarily off, and 3.17.2 took the full route. The maintenance tests passed `paths`, which skipped exactly this call.
3. After setting `applianceUpdates=false`, the owner installed 3.17.4 normally (`installed` at 10:46:58).

Separately, the journal shows that 3.17.3 never installed. On 28 November the Pi reset hard at about 23:03:49, seven seconds after the install's `npm ci`. The owner reported the Pi as stable afterwards, but that was 3.17.1. All three resets on 28 November happened during the heavy write phase of an update.

Other facts from the same output:
- `throttled=0x0` in the current boot;
- the kernel logs of boots −2 to −4 contain no hung-task, I/O, OOM or under-voltage messages;
- swap is zram;
- the card is an 8 GB SD at 85 %;
- systemd runs the hardware watchdog with a 3-minute timeout.

A storage stall that trips the watchdog fits these facts, but it is not proven.

## Changes

| Measure | Change |
|---|---|
| Read the manifest whole | New `restartCandidate()` in `post-update.mjs` reads the manifest with a 2 MB limit. Small state files keep the 4 KB limit. |
| Restart only when needed | `maintainAppliance` asks for the screen-confirmed restart only after a real tool refresh, not when the components are unchanged. |
| Never abandon an install for it | If scheduling the restart fails, it is logged and the verified install continues. The restart is then left to the owner. |
| Rehearse the real route | Tests now run `maintainAppliance` as the updater does, including the restart step that `paths` used to skip. A test with a full-size (60 KB+) manifest fails on 3.17.4's code (checked) and passes now. The light-path test compares against the published payload of the release now installed on the Pi (3.17.4). |

The changed host files are `deploy/ota/post-update.mjs` and `deploy/ota/appliance.mjs`, both existing updater files. The installed planner therefore chooses update-tools; see the validation.

## How 3.17.5 reaches the owner's Pi

The fix has to replace the updater files, so appliance updates must be on for this install. Leaving them off would let the app move ahead of the installed updater files, and a later update would then demand full system maintenance.

1. Set `applianceUpdates` back to `true`.
2. Install 3.17.5 from the screen. The **first** attempt still runs 3.17.4's updater code from memory: it refreshes the updater files (light, as on 29 November) and then stops with "Update incomplete" once more. This is expected.
3. Install again. The fixed updater verifies the files it just installed, schedules the restart correctly and activates 3.17.5.

Never run `update-appliance.sh` by hand.

## Not addressed here

- **The resets themselves.** The strongest measure is hardware: a 32 GB+ A2/U3 endurance card. Changing the watchdog timeout would need system maintenance or a manual command, so it waits for evidence and the owner's decision.
- **Kept from earlier releases:** 3.17.3's integrity check and repair, 3.17.2's `sync` steps and 3.17.4's press feedback.

## Validation (local)

See the release history entry for results.
