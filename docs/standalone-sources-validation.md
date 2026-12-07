# SOURCES validation — 5 December 2026

Candidate `2026.12.05-sources.1`, GUI 3.28.0, cache 103, based on published FOOTER main `ca5f6f1af1b3b4bc90c62d5b508f354a7102f71c`. [Scope, setup and remaining acceptance](standalone-sources.md). The owner separately authorized the review branch, required checks, scoped fixes, merge and signed preview publication with “Ja doe maar daarna pushen”. Live hardware experiments remain outside that approval.

## Local results

Tests ran on the Cloud Linux/Node 24.19.0 workspace, with browser simulation or isolated fake manager/hardware endpoints. They do not establish physical Pi audio, Spotify account access, thermal performance, synchronization or power stability.

| Check | Result |
| --- | --- |
| Final full JavaScript suite, including both recovery cases | 708 passed |
| Final source/recovery, HTTP, volume, manual-update and integrity regression scope | 68 passed |
| Full Python suite | 147 passed |
| Broad Chromium scope | First 56 of 75 passed before the Cloud disconnection; 26 passed after recovery, covering all 19 unfinished touch cases and repeating all seven source journeys |
| Compiled native WebKit: source setup, touch browsing and settings | 33 passed; two Chromium-CDP multitouch cases explicitly skipped |
| Production and offline worker journeys | 16 passed |
| Production build | Passed; main JavaScript 787,321 bytes before commit metadata changes |
| Production dependency audit | Zero reported vulnerabilities |
| Source shell/JavaScript syntax and whitespace | Passed |
| First review CI corrections: first-start, ready local server and source setup | 18 browser cases and 16 focused code/privacy checks passed; production build passed |
| Generated source systemd units/order, using isolated paths/executable stubs | `systemd-analyze verify` passed; no actual service started |
| Published FOOTER host-payload comparison | Deliberate `system` maintenance; 19 changed host entries; installer body and updater service/timer unchanged |

The final all-JavaScript and interrupted-browser completion runs passed before the review branch was prepared. Required GitHub verification remains the publication gate: all eleven review jobs and all eleven merged-main jobs must pass before the signing workflow. The published commit, signing run and public-channel result are recorded separately after publication without creating a documentation-only OTA.

## What is exercised

- Source-specific navigation and advertised transport restrictions; no MA library buttons, invented meter stream or simulated songs in standalone mode. Spotify queue display is read-only.
- Source-bound control/volume acknowledgements, including preserving a new source after a delayed old reply. Root HAT volume remains usable during another device operation and when MA is disconnected.
- Serialized source switching, reachable-MA group refusal, unreachable-MA independence, explicit confirmation, visible waiting and error recovery. Only fixed local services are stopped/restored; no other room volume or queue is changed.
- Official Soloist metadata/queue/position frames, bounded malformed frames, acknowledgements, disconnects, active-device changes and capability restrictions. Commands are never replayed automatically.
- Spotify artwork accepts only the expected HTTPS CDN hosts, uses opaque local identifiers and bounded image requests, and carries no MA authorization header.
- Narrow phone setup capabilities rotate and expire monotonically after 15 minutes. Real backend tests check control nonce, Origin, PIN/admin separation and rejection of unrelated device/update access through the setup link.
- Import rejects wrong hashes, incompatible ELF architecture, malformed archives and duplicate executables while retaining the previous binary. No archive member paths are extracted and the uploaded binary is not run as root.
- Own-player reconnection preserves identity, Louder output and every unrelated Squeezelite option; failure and pending-journal recovery restore the previous override. The systemd command parser retains the original arguments rather than Squeezelite's tokenized `/proc` contents.
- Source ownership starts at HAT volume zero, recovers a failed receiver and keeps cold-boot recovery from waiting on a player ordered after it. Quiescing for update/shutdown preserves selection without starting Squeezelite. Cancelling preparation can reselect Spotify or restore the original player at zero.
- Existing safe volume gestures, grouped-room independence, Wi-Fi/keyboard setup, owned dialogs, optional sound/sync journeys, settings Save, screen wake, smooth local progress and bounded HTTP fallback.

The final browser work caught an old Bluetooth-only acknowledgement check that discarded a valid Spotify amplifier reply; it now shares a tested source-session guard. Recovery review also caught the selected-but-quiesced input becoming a no-op after cancelled preparation; selection and saved service ownership now survive that path.

The first review CI exposed a stale first-start selector after introducing separate existing/local MA choices, and a real navigation regression: connecting an already-ready local server reopened installation. The existing-server selector is now unambiguous. Local installation and direct connection have distinct entry state; a ready server opens the prefilled connection form, and finishing local installation removes the completed installation panel before asking for credentials. The existing regression case and all 18 affected browser cases passed locally after the correction. Required CI is rerun on the corrected commit.

## Browser environment corrections

The initial native WebKit launch was blocked by a Cloud library check for `libGLESv2.so.2`. The matching official Debian library was made available in a user-owned path. The validator uses `ldconfig` rather than that path, so its host preflight was bypassed only after a real native-engine launch succeeded. The actual WebKit browser then ran the compiled interface; no application assertion was disabled. The two skipped multitouch cases require Chromium's CDP and pass in Chromium.

Request-fixture journeys block service workers so the test owns its fake API responses. Real production worker/offline behavior is covered separately by the 16 offline journeys. The first production phone run used a container LAN address that the Cloud proxy could not reach; rerunning with the explicit loopback remote address passed. These were test-environment failures, not evidence that an untested device path worked.

The later Cloud disconnection interrupted a Chromium run after 56 successful cases with no recorded assertion failure. It is not counted as a completed 75-case run. Persisted results and working files were checked after recovery. The 19 unfinished touch cases and all seven source cases then passed in one 26-case completion run before pushing.

## Resources, maintenance and device acceptance

The 771,689-byte FOOTER main bundle grows about 2.03%; there are no new npm dependencies. Source/setup screens remain lazy. This release adds one bounded backend Soloist connection/status loop, not a per-frame React update or another frontend meter stream. Visible setup has bounded status polling. Existing performance journeys check render/request budgets, live progress, stalled-stream fallback, paused PCM work and physical-wake event consumption. No absolute Pi latency, RAM or 60 fps result is claimed from those fixtures.

The accepted TOUCH and published FOOTER fixtures remain intact. The maintenance test explicitly expects a system refresh and verifies the unchanged calm installer body and updater units. The 900 MHz cap, actual dim acknowledgement, settle intervals, runtime reuse/integrity and GPU choice remain in force. OTA maintenance installs no optional package and starts no new source; the later owner-confirmed source-software job uses the update lock, bounded lifetime and low CPU/IO priority.

Still to accept on the real device: official Spotify key/account pairing and restrictions, HAT audio and phone volume behavior, selection and failed/cancelled update recovery, cold boot at zero, phone setup on the home network, measured local-MA capacity and sustained playback/library import. Local MA remains gated on a 4 GB-class Pi and available resources. No amplifier gain, PD contract, GPIO wiring, kernel, driver or existing audio-rate setting was changed or tested on the Pi.

## Publication evidence — 5 December 2026

- PR #57 corrected review head `6b0fb1f6369ad0df2b7e0a8861483d24eb5d7b4d`: all eleven jobs passed in [47584319713](https://github.com/ducasebas/daw-one-music-interface/actions/runs/47584319713). The first review run's two failures were corrected as described above; they were not treated as passing retries.
- Main `ebe78a159bb6b1ecab453272fe22ff33148900dd` shares the reviewed tree `0862078626c1cfdd368798db78dcdca581e8dc57`. All eleven jobs passed in [47584817063](https://github.com/ducasebas/daw-one-music-interface/actions/runs/47584817063). Node 22/24 checks passed; the reviewed Node 24 log records 708 code tests, 147 Python tests and zero audit vulnerabilities. The main production job records 16 offline and 12 native WebKit cases passed. The two corrected wizard flows also passed 18 local native WebKit cases.
- [Signed publication 47585192815](https://github.com/ducasebas/daw-one-music-interface/actions/runs/47585192815) passed all steps. The packaged code passed 708 tests again before signing. The archive, OTA manifest and signature are public; the archive is 20,358,412 bytes. The local review archive's full 519-file inventory had already been verified before publication; the publisher adds the project public key and verifies its own generated inventory.
- The pipeline's public signature/selection check at 23:59:02 UTC selected commit `ebe78a1`, release `2026.12.05-sources.1`, sequence `47585192815`, with `public: visible`. Release notes were updated and read back. No additional full-archive download was required.
- These post-publication notes are local for the next authorized source update. Publication is not Pi installation or physical acceptance.
