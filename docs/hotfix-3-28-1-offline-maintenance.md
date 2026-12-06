# Offline system-maintenance preflight — 3.28.1 repair

Candidate `2026.12.06-sources.1`, cache 104, based on published SOURCES main `ebe78a159bb6b1ecab453272fe22ff33148900dd`. The owner separately authorized its review, required GitHub checks, fixes within scope, merge and signed publication on 6 December 2026. See the [approval history](release-history.md). Publication and physical acceptance remain separate.

## Observed device result

On 6 December the owner's health readback still reports TOUCH `2026.12.03-touch.1`, commit `d1a57ebd9cce2e51827d38121273b23d20ec0d56`, with Music Assistant disconnected. The signed SOURCES candidate downloaded, passed verification, reused its runtime and entered installation. Maintenance recorded `checking` and then failed before any browser/display/manager phase. A later timer run retained that failure and exited without replaying maintenance. Its `Result=success` describes that later check, not successful installation.

The recorded public error is `System maintenance stopped: Checking system components. The previous app has been kept.` The older helper discards the subprocess stderr, so that log cannot distinguish every preflight failure. No activation or new GUI was observed; the old trace file contained only older entries and does not diagnose this attempt.

## Confirmed dependency chain from the next failed attempt

The subsequent read-only device checks passed the candidate's actual `--check`: its release inventory, ownership and permissions were accepted. MA reported server version 2.10.9 and other available players, but `player-missing` for TuneBox. Thus reconnecting the MA server alone cannot resolve this case.

The local player journal identifies the reason: `tunebox-player.service` repeatedly exits in `ExecStartPre` at `player_power_guard.py`, with `Verified PD setup is not ready`. `startupMaximum20V` is enabled. Its durable qualification is a failed result (`No supported 20 V profile of at least 60 W is offered`), timestamped 4 December 13:43:32 CET, before SOURCES was published. The current startup result refuses to repeat it (`Automatic PD setup is blocked; complete power setup manually`). The stored failure predates this update attempt; it does not prove when or why the rail changed.

At that readback INA228 measured 15.0189 V, about 0.3945 A and 5.925 W. HUSB238 reported an active 15 V / 3 A contract and selected 15 V, while its offered profiles included 20 V / 3 A. An offered 60 W profile is not an active 20 V contract or verified startup proof. The owner did not intentionally change the supply setting; the cause of the transition to 15 V is not established by these logs.

The causal chain is therefore: failed automatic PD qualification → local player cannot start → MA cannot find TuneBox → the old strict host preflight rejects installation. Keep the existing PD guard, qualification/error evidence and startup preference intact. Do not select another voltage, rerun PD negotiation or fabricate qualification to get an update installed. The installer repair can instead use the existing manual local-silence path without making audio startup eligible.

## Reproduced contradiction and repair

The real Node preflight extracted from `deploy/update-appliance.sh` rejected an offline/silent manual update. Its unconditional `canUpdate` requires connected MA/player state, while the GUI and updater explicitly support `canInstallManually` with read-only ALSA silence proof. The actual device state matches this blocking condition. This is a reproduced software defect; it is not evidence of a watchdog, power or storage fault.

The root updater now passes its validated request type through `maintainAppliance` to the signed installer. Only `manual: true` produces `TUNEBOX_APPLIANCE_MANUAL=1`; automatic/default requests explicitly pass zero rather than inheriting an ambient flag. Direct root `--apply` is also an explicit manual operation. Manual preflight uses the same local silence/device guards as the GUI; scheduled OTA retains strict `canUpdate`. Bluetooth, Spotify, active software setup, measurements and device faults still block installation. Missing/active ALSA status cannot prove silence.

Failed full-system subprocesses now retain at most 16 KiB of stderr in the root-only `maintenance-error.log` next to the private maintenance state. Public progress retains fixed safe labels and does not expose subprocess arguments or that diagnostic text. The existing lock, failed-maintenance replay prevention, ownership/signature checks, dimming, CPU cap, pauses, runtime reuse and every later install phase remain in place.

## First-upgrade constraint

The installed TOUCH updater does not forward the new request context. A legacy OTA call without it deliberately stays strict, even when it came from a manual button. Merely publishing this candidate cannot repair that first offline delivery step.

If the existing MA server/player can reconnect, the current signed SOURCES update can be retried from Check for updates and Install update, with playback paused. No failure state, lock, signature check or installed metadata should be deleted or bypassed. The observed PD-blocked player cannot take this route without a separate power recovery decision; repeated installation of published 3.28.0 will still fail.

`deploy/repair-updater.py` provides the one-time updater-tool refresh for that first offline hop. Its approved invocation must pin the helper itself by SHA-256 and use a full immutable published Git commit. The helper also pins each of the three repaired updater modules to its exact reviewed SHA-256, independently of the download response. It refuses unfamiliar/tampered installed tools, validates the installed publisher/import checker against the current release inventory, preserves the existing lock inode, requires an idle updater with no pending request/recovery and rechecks after downloading.

Only `update.mjs`, `appliance.mjs`, `policy.mjs` and the updater startup inventory change. The existing atomic host-file publisher stages the batch and writes its inventory last; the old files are flushed to a private backup first. A normal publication/readback failure restores and rechecks the old updater. A repeated successful repair is a no-op. No timer/unit, installed release metadata, app slot, manager, audio setting, PD policy/proof or power register changes. No update is started. After the approved repair, the owner uses the normal GUI to install 3.28.1; the published 3.28.0 candidate itself remains unchanged and still has the strict guard.

If the device loses power during the repair, its inventory check must continue to refuse a partial tool batch. Keep the backup for recovery rather than deleting the inventory or forcing a mixed updater to run. No physical interruption has been tested. Do not prescribe a full manual host refresh outside the calm installer or patch the signed candidate in place.

## Validation and scope

The published SOURCES source payload and complete installer are pinned separately from accepted TOUCH. Frozen historical fixtures are unchanged. Tools-only test fixtures now intentionally use matching installer bodies; the genuine preflight body change explicitly requires `system` maintenance. A separate comparison proves that the remainder of the installer and the updater service/timer stay identical to published SOURCES.

The real preflight is exercised through a child Node process with real loopback HTTP and read-only fake ALSA files: explicit manual offline success, scheduled/legacy refusal, active/missing ALSA refusal, fault/measurement/Bluetooth/Spotify/software refusal, direct-root intent and the normal connected idle path. Before the repair, the two legitimate offline cases failed; all twelve pass after it. Forwarded root flags, private error bounds/permissions and public redaction are tested alongside existing manual-update and maintenance recovery cases.

Local validation on 6 December:

- All 723 JavaScript checks pass, including the 73 focused maintenance/manual-update/runtime checks.
- All 158 Python checks pass after adding the bootstrap and failed-PD-proof regression. The bootstrap's real publisher/checker runs on isolated temporary trees; no system service or hardware is operated.
- Ten Chromium install journeys pass: group confirmation, pending feedback, offline silence failure/retry, update review, running progress, persistent system errors and recovery when the updater stops answering.
- All sixteen production/offline browser journeys pass, including cached startup, first-visited setup screens and phone-control recovery.
- The production build and release-bundle packaging pass. The main JavaScript chunk is 787,344 bytes, compared with published SOURCES' 787,321 bytes; there is no GUI layout or animation change.
- Shell syntax and Git whitespace checks pass. No dependencies, service/timer definitions, audio settings, later install phases or hardware wiring change.

The one-time repair's ten isolated Python cases exercise the real file publisher/import checker, byte-pinned modules, unchanged app identity, repeat no-op, bad downloads, altered installed files, symlinks, active/pending/racing requests and rollback after partial publication or final readback failure. A separate PD regression retains the failed-qualification block without opening the bus or repeating a request. No physical PD experiment is involved.

The installed TOUCH `maintenance.mjs` and this candidate's unchanged module have the same SHA-256 (`ab7604e5af364f342be4e7795d805ab6457ff00435b2754f1f4db2643ec3f52e`), checked against the exact accepted Git tree. The new appliance wrapper can therefore use its existing `maintenancePaths` export without introducing a missing dependency in the one-time refresh. The bootstrap's own SHA-256 is `eafb3de76114aa7804904b1ebfa9aa1e669b5657cba9e56816cb86c59f4efb22`; verify it against the immutable approved commit before giving the installation command. Any later edit requires a new helper checksum and validation.

These are Cloud software/fixture results. New-version GitHub CI, publication, the first upgrade on the owner's installed updater and physical Pi installation remain unverified. The bootstrap is prepared locally; no download or installation command for unpublished code has been given to the owner.

## Published result — 6 December

PR #58, main `bce4d3597696097d18d1bf6a9441b92edea67223`, matches the fully reviewed tree. All eleven review and eleven main Verify checks passed. The signed release is public and the anonymous standard selector chooses it. Its 20,369,167-byte archive has SHA-256 `b58acf261a58752d09b6ca37fd33abbd674fff12bb0960f3583935bf9d6d16ca`; Ed25519 verification uses the existing owner-confirmed project key. The complete 522-file inventory, public key, cache 104 and all four pinned repair-file hashes pass. Publication workflow `47634871721` is waiting for its final cache check. These publication notes stay local for the next authorized release rather than causing another OTA.

The first-hop helper and three actual downloads were also exercised against the exact accepted TOUCH source files from `d1a57ebd9cce2e51827d38121273b23d20ec0d56`, preserving the app identity and passing a second no-op run in an isolated Cloud fixture. No Pi, source software or PD operation was exercised. After the approved byte-checked helper command, choose Check for updates and explicitly install GUI 3.28.1; the 3.28.0 candidate itself remains strict. Keep the saved PD failure and audio-start guard intact.

## Confirmed device installation and temporary MA recovery

The owner subsequently supplied successful 3.28.1 installation and matching API health at main `bce4d3597696097d18d1bf6a9441b92edea67223`. The perceived failure message occurred while the new attempt was still running; the supplied trace completed normally. Preserve the accepted `tests/fixtures/ota-3.28.1` baseline.

Power setup itself had another circular gate: both server preparation and root power actions required a connected MA player, while failed opt-in PD startup qualification prevented that player from starting. At the owner's explicit request to recover now without new software, the existing configuration API disabled all three automatic PD startup flags, with a private backup at `/var/lib/daw-one-updater/power-recovery-p35itadl`. The local master was muted at 5% before restarting only the player and backend. The owner reported MA connected and the player active. No PD profile was requested, no proof fabricated and no hardware voltage changed by the script. Keep the optional automatic startup policy off until the owner deliberately reconfigures it. Audible playback and reboot recovery remain open.
