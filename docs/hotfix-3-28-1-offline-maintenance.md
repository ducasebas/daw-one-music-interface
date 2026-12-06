# Offline system-maintenance preflight — local 3.28.1 repair

Candidate `2026.12.06-sources.1`, cache 104, based on published SOURCES main `ebe78a159bb6b1ecab453272fe22ff33148900dd`. Local diagnosis/repair follows the owner's failed-install report; no new publication is authorized yet.

## Observed device result

On 6 December the owner's health readback still reports TOUCH `2026.12.03-touch.1`, commit `d1a57ebd9cce2e51827d38121273b23d20ec0d56`, with Music Assistant disconnected. The signed SOURCES candidate downloaded, passed verification, reused its runtime and entered installation. Maintenance recorded `checking` and then failed before any browser/display/manager phase. A later timer run retained that failure and exited without replaying maintenance. Its `Result=success` describes that later check, not successful installation.

The recorded public error is `System maintenance stopped: Checking system components. The previous app has been kept.` The older helper discards the subprocess stderr, so that log cannot distinguish every preflight failure. No activation or new GUI was observed; the old trace file contained only older entries and does not diagnose this attempt.

## Reproduced contradiction and repair

The real Node preflight extracted from `deploy/update-appliance.sh` rejected an offline/silent manual update. Its unconditional `canUpdate` requires connected MA/player state, while the GUI and updater explicitly support `canInstallManually` with read-only ALSA silence proof. The actual device state matches this blocking condition. This is a reproduced software defect; it is not evidence of a watchdog, power or storage fault.

The root updater now passes its validated request type through `maintainAppliance` to the signed installer. Only `manual: true` produces `TUNEBOX_APPLIANCE_MANUAL=1`; automatic/default requests explicitly pass zero rather than inheriting an ambient flag. Direct root `--apply` is also an explicit manual operation. Manual preflight uses the same local silence/device guards as the GUI; scheduled OTA retains strict `canUpdate`. Bluetooth, Spotify, active software setup, measurements and device faults still block installation. Missing/active ALSA status cannot prove silence.

Failed full-system subprocesses now retain at most 16 KiB of stderr in the root-only `maintenance-error.log` next to the private maintenance state. Public progress retains fixed safe labels and does not expose subprocess arguments or that diagnostic text. The existing lock, failed-maintenance replay prevention, ownership/signature checks, dimming, CPU cap, pauses, runtime reuse and every later install phase remain in place.

## First-upgrade constraint

The installed TOUCH updater does not forward the new request context. A legacy OTA call without it deliberately stays strict, even when it came from a manual button. Merely publishing this candidate cannot repair that first offline delivery step.

If the existing MA server/player can reconnect, the current signed SOURCES update can be retried from Check for updates and Install update, with playback paused. No failure state, lock, signature check or installed metadata should be deleted or bypassed. For a first installation with no reachable MA server, a separately prepared one-time trusted updater-tool refresh is still needed before the normal GUI install. Do not prescribe a full manual host refresh outside the calm installer or patch the signed candidate in place.

## Validation and scope

The published SOURCES source payload and complete installer are pinned separately from accepted TOUCH. Frozen historical fixtures are unchanged. Tools-only test fixtures now intentionally use matching installer bodies; the genuine preflight body change explicitly requires `system` maintenance. A separate comparison proves that the remainder of the installer and the updater service/timer stay identical to published SOURCES.

The real preflight is exercised through a child Node process with real loopback HTTP and read-only fake ALSA files: explicit manual offline success, scheduled/legacy refusal, active/missing ALSA refusal, fault/measurement/Bluetooth/Spotify/software refusal, direct-root intent and the normal connected idle path. Before the repair, the two legitimate offline cases failed; all twelve pass after it. Forwarded root flags, private error bounds/permissions and public redaction are tested alongside existing manual-update and maintenance recovery cases.

Local validation on 6 December:

- All 723 JavaScript checks pass, including the 73 focused maintenance/manual-update/runtime checks.
- Ten Chromium install journeys pass: group confirmation, pending feedback, offline silence failure/retry, update review, running progress, persistent system errors and recovery when the updater stops answering.
- All sixteen production/offline browser journeys pass, including cached startup, first-visited setup screens and phone-control recovery.
- The production build and release-bundle packaging pass. The main JavaScript chunk is 787,344 bytes, compared with published SOURCES' 787,321 bytes; there is no GUI layout or animation change.
- Shell syntax and Git whitespace checks pass. No dependencies, service/timer definitions, audio settings, later install phases or hardware wiring change.

These are Cloud software/fixture results. New-version GitHub CI, publication, the first upgrade on the owner's installed updater and physical Pi installation remain unverified. A one-time offline updater bootstrap has not been built or prescribed; reconnecting the existing MA server is the immediately available first-upgrade route.
