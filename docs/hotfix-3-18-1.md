# GUI 3.18.1 · INSIGHT (hotfix)

Release `2026.11.30-insight.2`, service-worker cache 83. Builds on [3.18.0](update-3-18-0.md); nothing else changes.

## Observed on the owner's TuneBox (30 November 2026)

No sound after a reset, with Music Assistant connected and the player running:
- the Louder kernel log showed `channel volumes: Left=-110dB, Right=-110dB`;
- `/var/lib/daw-one-manager/standby.json` held the gains saved by an automatic local pause (Music Assistant loss);
- the screen showed no **Resume locally** button.

## Cause

`LocalPauseStore` keeps the screen's pause state only for the same kernel boot. The manager's gain record and the muted gains themselves survive a boot (ALSA restores the last mixer state). After a reboot the amplifier stayed muted while the screen no longer knew about the pause.

## Change

- `server/music-recovery.js`: `restoreAfterBoot()` runs once at backend start after a new kernel boot. It undoes the previous boot's local pause (`local-standby` off, which restores the saved gains) and lowered local volume (`local-volume` step 0), then records the boot.
  - A pause made during the current boot is never undone.
  - It retries for about a minute while the manager starts.
  - Hardware without the Louder gain controls is left alone.
- Nothing plays after a boot until a queue starts, and Music Assistant's volume still applies.

No `deploy/` file changes, so the update takes the same light path as 3.18.0.

## Validation

- `tests/music-recovery.test.js`: restore once on a new boot, none on the same boot, retry, no undo of a same-boot pause, unsupported hardware.
- `tests/music-recovery-http.test.js` seeds same-boot state, so it still covers the automatic pause unchanged.

## Owner's immediate fix (already applied)

The owner restored both channel gains to −9 dB with `amixer`, removed the stale manager records and ran `alsactl store`. Sound returned.
