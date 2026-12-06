# RECOVERY validation

GUI 3.28.2 publication was approved on 6 December 2026; the configured remote checks and signed publication are pending. The owner separately authorized and confirmed the immediate DSP recovery on the existing installed software. No new PD contract or hardware experiment was performed.

## Reproduction and correction

- Eight power/progress regressions: the original implementation passed one and failed seven. All eight pass after the change. The captured missing-local-player state can recover power without MA only with physical silence; active/unknown audio, faults, Bluetooth/Spotify, source work and measurements remain blocked. No MA/group command is sent offline. Every playback subdevice is checked.
- The original ordinary Bass curve applied boosts to six bands. +2/+3/+4/+6 dB could drive a −9 dB baseline to −12/−18/−24/−36 dB channel gain. The actual device reported both channels at −33 dB and master raw 64. Four dedicated level regressions now cover repeated tone changes, relative bass response, asymmetric channels and preservation of established gains through presets/defaults. Advanced headroom and rollback tests remain.
- The owner authorized immediate recovery with the existing manager: master muted at 5%, private backup, positive bands removed, both channels verified at the earlier −9 dB. The owner confirmed normal sound after unmuting. This candidate contains no automatic gain increase or automatic PD opt-in.
- The dimming test reproduces the stale Available/Checking handoff and checks restart persistence, a monotonic timeout and failure restoration. The display stop/restart check confirms the valid durable marker caps brightness at 5% instead of writing 80%. Malformed records fail open to normal preferences; shutdown can still remain black.
- Eleven user-attenuation checks cover the 2% fade, no increase from a quieter level, precise stored percentages, new-gesture cancellation, stale sessions, immediate safety zero, manager restart/ceiling changes, bounded settings, offline MA independence and the simulator. Every ALSA write stays at or below unity raw 103, even if an external writer left the master above it.

## Local verification

| Check | Result |
| --- | --- |
| JavaScript, complete suite | 749 passed, no skips; Node 24.19.0 |
| Python, complete suite | 159 passed |
| Original immutable 3.28.1 bootstrap | Ten cases passed with the exact frozen published modules; hashes unchanged |
| Root volume path after final pacing change | 26 focused cases passed, including the actual HTTP event API with MA offline |
| Runtime/host plan | 19 passed; exactly ten source host dependencies declared; complete installer and updater service/timer unchanged |
| Chromium | All 73 selected journeys covered; the final busy-state correction passed its three affected rechecks |
| WebKit | All 85 selected journeys covered, including the configured wall journeys; the two corrected cases and the new mute workflow passed four rechecks |
| Production/offline | 16 passed |
| Warning visibility | Three journeys passed in each browser: before installation, during active update and after loss of updater contact |
| Local package | Release ID and all 523 packaged files verified; unsigned and unpublished |
| Dependency audit | Zero vulnerabilities; no dependency or lockfile change |
| Production build | Passed; main JavaScript about 792.5 kB, roughly 0.66% above installed SOURCES |

Browser coverage includes independent volume during an MA outage, local/group scope, drag/cancellation and ceilings, both volume presentations, the new default/configurable attenuation, DSP readback, English/Dutch power confirmation, stale offers, update review/progress, offline recovery and wall navigation. Tests use isolated simulator servers and do not certify physical audio latency or the Pi's thermal/power behavior.

## Failures found and resolved

The new preference required adding `muteVolume: 2` to the explicit settings-normalization expectation; the complete suite was rerun and passed. Restore-defaults tests now require existing channel levels to remain unchanged rather than expecting an unsafe 0 dB reset.

The broad browser run found a real compact-view interaction: a second mute tap could appear enabled during the remaining fade and be ignored. All layouts now expose the busy state until that toggle completes, while volume gestures stay usable. The affected workflow passes in Chromium and WebKit. A WebKit-only setup failure was a test readiness race: it evaluated a missing song-title element before the lazy screen mounted. The test now waits for the real heading and keeps all browser-boundary assertions; its recheck passed.

Early overlapping local test jobs shared a default simulator port and regenerated shared build assets. Those interrupted runs were excluded from acceptance. Final browser servers used separate ports/state directories with frozen assets; offline production tests ran after browser jobs finished. No product assertion or configured check was disabled.

## Remaining release and hardware checks

Local validation and package verification are complete. The staged-source privacy and host-integrity checks also pass (21 cases). The owner now approved the review branch, configured CI, merge and signed preview publication. Those configured checks must pass before publication; their results are recorded separately from local and physical acceptance.

The owner still needs to confirm the new mute level and cancellation with real sound, uninterrupted dimming across the actual update handoff/display restart, exact installed build/commit, the display service and ordinary reboot recovery after an authorized install. The installed 3.28.1 frontend starts the first upgrade, so its early Checking transition can still show the old bright flash once. Keep automatic PD startup off until the owner deliberately reconfigures it on the device.

## Review CI correction

The full configured review run caught a missing semantic pending state in the compact mute path: the button was busy, but the footer status still said idle because user attenuation has its own independent lane. The status now reflects that pending mute without adding a separate footer loading ring or blocking local volume/other transport. All six existing footer-feedback journeys passed locally before updating the approved review branch.
