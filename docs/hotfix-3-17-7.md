# GUI 3.17.7 · LIGHT: scope

Release `2026.11.29-light.1`, service-worker cache 80, on top of GUI 3.17.6 (TIDY, `7a5fa15`, published but not installed). The owner asked for it on 29 November 2026 ("Bereid de lichte update voor ja"). Publishing needs the owner's separate approval (see `AGENTS.md`).

## Why

On 29 November the 3.17.6 install stopped at 18:29:48, eleven seconds after `npm ci`, the same point as three earlier failed installs (28 November 23:03; 29 November 12:05 and 12:20). Four other installs got through that point. This time the owner found the Pi with its red LED flashing fast; it recovered only after a power re-plug. The Apple 90 W supply was connected and no music was playing. The heavy phase right after `npm ci` rewrites about 700 package files, runs a recursive `chown` and `chmod`, hashes the release and flushes everything to the 8 GB card. Resets during playback also showed the red LED. This points to a dip on the Pi's 5 V rail under combined load. It is unproven: no meter reading was taken during a fault.

## Change

| Measure | Change |
|---|---|
| Reuse unchanged packages | When the signed `package-lock.json` is byte-identical to the running release's and the running release's packages pass the integrity check, the new slot reuses `node_modules` as hard links (`cp -al`) instead of running `npm ci`. In a local check, 701 files took 34 ms, with link count 2 and owner root, mode 644. |
| Lower priority | The remaining steps (permissions, linking) run with `nice -n 19`. Permissions are set on the release files before linking, so the shared packages are not touched again. |
| Safe fallback | A different lock file, damaged packages in the running release, or a failed link removes the partial `node_modules` and builds it with `npm ci` as before. |

Both changes are in existing updater files (`deploy/ota/verify-tree.mjs`, `deploy/ota/update.mjs`), so the installed 3.17.5 planner chooses update-tools. 3.17.7 includes everything from 3.17.6.

## Limits

- **The first install of 3.17.7 is still heavy.** It runs 3.17.5's updater code in memory, which uses `npm ci`. Later updates take the light step.
- **Linked packages share files between the running release and the previous one.** A package file emptied by a power cut affects both. Rollback therefore does not help for that case, but the existing integrity repair rebuilds `node_modules` with `npm ci`.
- **This does not fix the cause of the 5 V dips.** That needs hardware checks: the HAT's 5 V regulator, how the display is powered, and the SD card.
