# GUI 3.21.1 · RADIO (hotfix)

Release `2026.12.01-radio.2`, service-worker cache 90. Builds on [3.21.0](update-3-21-0.md).

## Observed (1 December 2026, evening)

After the resets that afternoon, the sound was gone although Music Assistant played and Squeezelite ran. The kernel log showed the amplifier channels at −110 dB: TuneBox's local pause. TuneBox sets that pause by itself when it loses Music Assistant.

By design until now, reconnecting never lifted that pause ("Reconnecting never restores the amplifier level automatically"). A tap on Resume, or the `/api/local` resume call, was needed. The owner asked: "this must happen automatically from now on, so it never happens again".

## Change

`server/music-recovery.js` and `server/index.js`:
- **Remembering who paused.** `LocalPauseStore` records whether a pause was automatic (`automatic: true` in `local-pause.json`). The record survives an app restart in the same boot, and any other save clears it.
- **Lifting it automatically.**
  - `MusicRecovery.update()` lifts an automatic pause once Music Assistant is connected and there is no playback fault, and no blocked source is active: Bluetooth, sync, a measurement, an update or a shutdown.
  - It sends only `local-standby` with `enabled:false`, never a room or queue command. Music Assistant's own volume still applies.
  - A failed attempt keeps the pause and retries on a later update, at most every 30 s.
- **Unchanged.**
  - A pause the owner made (the screen's pause, local standby by button or setting, a manual pause in the outage dialog) is never lifted automatically.
  - After a new boot, `restoreAfterBoot` still restores as before.

There are no `deploy/` changes, so the update takes the light path.

## Validation

- `tests/music-recovery.test.js`:
  - an automatic pause is lifted after reconnecting, not before, and a later outage pauses again;
  - a manual pause, a playback fault and a blocked source keep the pause;
  - a failed resume retries only after 30 s;
  - the automatic flag survives a same-boot restart and clears on other saves.
- `tests/music-recovery-http.test.js`, with the real backend, Music Assistant and manager fixtures: an outage pauses, reconnecting lifts the pause by itself, no room or queue commands are sent, and nothing more happens after an app restart.
