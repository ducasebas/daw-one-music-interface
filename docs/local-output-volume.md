# Local output volume — GUI 3.27.1 LOCAL

Published on 3 December 2026 through PR #53, main `6f7dd3ecca2dca3fba6c4ea1cc6d6eedff86f57f`, after all eleven review and main CI jobs passed. Signed publication and public-channel verification passed in 47090909206; the public OTA channel selects this exact release. [Publication and approval](release-history.md). Direct hardware experiments remain outside the approval. The accepted device baseline remains GUI 3.27.0 READY until installation is confirmed.

## Contract and cause

Every TuneBox volume and mute control belongs to the amplifier in that TuneBox. Selecting a Music Assistant room/group must never redirect it. Missing MA data, a disconnected server or a pending room/setup task must not disable local amplifier volume. Music playback, queues and grouping remain controllable through MA. The external digital source keeps its own fixed level and external hardware amplifier.

The supplied diagnostic showed a selected virtual Squeezelite group, a physical TuneBox endpoint at 12 and a remote digital endpoint at 100; the wall displayed 100. The PCM configuration identified the actual local endpoint independently of the configured/default MA selection. The old implementation used the configured ID, fell back to the selected player when the local lookup failed, explicitly offered a group-volume fallback and exposed other-room/group volume controls. These routes violate the contract.

## Implementation

The root manager gains a narrow, serialized ALSA lane for only `Digital Volume` on `LouderRaspberry`. It does not depend on the MA connection, player inventory, selected room, global manager task lock or DSP setup. It changes no per-channel gain, EQ band, PD setting or power limit. Ordinary volume and mute use that lane from the wall and paired remote. Reductions and mute remain possible while configuration cannot be read. Increases obey the saved TuneBox ceiling; an older queued increase cannot undo a mute. A source change or manager restart cancels stale increases, while a mute/minimum request remains valid.

The owner confirmed the separate integer control, range 0–127, current raw value 103. The pinned driver defines raw 103 as unity (0 dB); 127 would add 24 dB. The controller caps its entire user range at 103. Minimum is raw 0; nonzero values cover approximately −60 to 0 dB. The driver's minimum is very high digital attenuation, not a switched-off amplifier. Existing DSP headroom and the last confirmed −9 dB channel gains are retained. The known TLV warning is tolerated only for a complete, validated targeted read and that exact metadata error. Writes use quiet `cset` and verify the integer readback.

There is a deliberate one-time **Finish local volume setup** action. It identifies the physical endpoint using the PCM identity, refuses a group or external volume-control redirect, confirms the local master is at minimum, sets only that endpoint's MA input to 100 and disables its MA volume/mute controls. It verifies those settings and leaves local output at 0. No automatic loudness restoration or autoplay occurs. A failed setup retains local minimum/control and reports the error. Other endpoints receive no volume/configuration command. This action needs the normal settings unlock and a same-origin control token.

Before either local Squeezelite unit starts, a bounded oneshot guard restores the last saved master level, clamped to the current ceiling, including its mute state. Without a valid saved level it selects 0. This runs after ALSA restore and before the backend reads volume; a failed check leaves the local player stopped while the GUI can still open. A driver unity default cannot start the new fixed-level source before that guard. Readback checks confirm driver state, not measured acoustic output; real device acceptance remains required.

Bluetooth also uses the master lane: its channel gains stay at their saved baseline, the Bluetooth stream remains fixed-level, and source changes first lower the master to 0. The independent master means automatic DSP cannot overwrite volume/mute. Legacy room/group volume and mute commands are refused before contacting MA; Rooms retains selection, grouping and music movement without any room/group volume controls. An external endpoint at 100 does not violate TuneBox's own ceiling.

## Deliberate system-update plan

This changes a root helper, so it **cannot use READY's application-only/update-tools path**. The installed planner must report `system`. The candidate is compared with the accepted READY payload in `tests/fixtures/ota-3.27.0/host-payload.json`. The exact declared source/dependency differences are:

- `deploy/install-manager.sh` (startup guard and ordered player/UI dependencies)
- `deploy/manager/output-boot.mjs` (bounded local startup check)
- `deploy/manager/output-volume.mjs` (new narrow controller)
- `deploy/manager/root-adapter.mjs` (registration, local policy and Bluetooth handover)
- `deploy/manager/bluetooth.mjs` (fixed input behind the local master)
- `shared/device-manager.js` (validated commands, independent request lane)
- `shared/volume.js` (new manager dependency; its source is unchanged)

The regression still checks that READY itself took the light path from 3.26. It asserts the exact seven-file scope and unchanged installer body, updater service and timer for LOCAL; it does not disguise a system refresh as a light update. One startup unit and two player dependency drop-ins are added; no updater files, packages, kernel/driver, GPIO, EEPROM or boot-file changes are introduced. Existing inventory, atomic replacement and recovery checks remain. Keep the 900 MHz install cap, playback pause, actual display-dim observation, 3-second heavy-step settles, low-priority storage work and GPU setting unchanged. Publication requires a fresh approval and full configured CI. During an authorized install, music is already paused before device-service replacement. After fixed-input setup, manual rollback is offered only to a signed inventory containing local amplifier controls; an older GUI must not be offered with its only volume path disabled. Automatic storage-recovery paths still require the normal integrity checks and device acceptance.

## Validation and device acceptance

Software regression coverage includes the supplied topology with anonymized IDs, offline MA, missing inventory, concurrent setup, muted/pending volume, ceiling and unity bounds, targeted TLV errors, failed readback, settings/source changes, legacy commands, paired phone routing and the fixed-input transaction. See [the candidate validation report](local-output-volume-validation.md) for completed runs.

No live ALSA write or MA settings change has been performed on the owner's Pi. After approved delivery, confirm local level/mute with the virtual group selected and the remote digital endpoint at 100; then confirm loss/reconnection of MA does not take away the amplifier controls. Check Bluetooth source changes at a low user-selected level. A software fixture cannot certify real amplifier output, MA reload behavior, audio continuity or power stability.

Primary sources: [pinned TAS58xx integer-volume implementation](https://github.com/sonocotta/tas5805m-driver-for-raspbian/blob/ac10e740533bd1330aa210ddd227d51bbcb6607d/tas58xx.c#L574), [MA 2.10.9 individual volume command](https://github.com/music-assistant/server/blob/2.10.9/music_assistant/controllers/players/controller.py#L944), [Squeezelite endpoint volume method](https://github.com/music-assistant/server/blob/2.10.9/music_assistant/providers/squeezelite/player.py#L200), [MA individual-player controls](https://www.music-assistant.io/settings/individual-player/).
