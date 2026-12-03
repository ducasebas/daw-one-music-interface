# Device readiness validation

The initial local work and the measurements below were made against FLOW. Before
publication, GitHub main was found to have advanced to 3.26.1. The candidate was
integrated onto `1beac191398119cd9d2160393bbfb784fd675c75`, keeping the newer Bluetooth,
volume, GPU, backlight and calm-install work. The owner approved publication on
2 December 2026 with “Push maar”. Current identity: GUI 3.27.0 READY,
`2026.12.02-ready.1`, cache 98. Physical acceptance remains separate.

## Published candidate

READY was published on 2 December 2026 through [PR #52](https://github.com/ducasebas/daw-one-music-interface/pull/52), main `f5e985dd834b3ea476c393e2172eee1a9d14fa4d`, cache 98. The source tree is identical to the final reviewed head. All eleven review Verify jobs (46978631828), all eleven main jobs (46979550908) and signed publication/channel verification (46980341631) passed. Final configured coverage: 647 JavaScript and 139 Python tests on Node 22/24, 317 Chromium, 16 production/offline and 12 WebKit cases. Production audit is clear. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-f5e985dd834b3ea476c393e2172eee1a9d14fa4d); the channel selected this exact commit publicly.

The final integration corrected the volume-repeat reference while retaining the safe drag cap and cancelling held buttons on a room change. Both native power confirmation flows give way to the preparation surface; errors return to the dialog. Outdated release/manual-pause assertions were replaced with checks of the requested automatic preparation. The complete configured pipeline passed after these corrections. Device acceptance remains unobserved.

## Integrated candidate

The installed-3.26 runtime-integrity regression passed: only existing updater
modules change, so the installed planner uses the light path. Current manager,
progress-page, button-reader and other host files are retained byte-for-byte.
The preparation also observes fresh backlight telemetry before installation.
A first integrated Node run exposed a missing import in a new test fixture; the
corrected targeted readiness/maintenance/integrity run passed all 50 cases.
The full configured CI result is recorded after publication. The older checks and
FLOW comparison below are historical evidence, not tests of the newer base.

## Completed local checks

- Full Node run: 566 passed. After the final maintenance-classification regression
  was added, the affected maintenance, runtime and readiness suites passed all 41
  cases, including that new case. This covers 567 distinct Node cases across those
  runs, rather than claiming a single 567-case run.
- Python helper/installer suites: 138 passed.
- Broad Chromium run: 50 passed, covering wall layout, volume safety, rooms,
  preparation, physical-button settings, manual installation and update progress.
- Additional Chromium performance/startup checks: six passed. They cover bounded
  paused-shell commits and requests, local seek progress, state-channel fallback,
  paused PCM leases, wake navigation and a stalled branding-media deadline.
- Final localized Chromium feedback/readiness run: nine passed. Pending volume
  cannot leak across a room change; old replies cannot restore the previous
  selection; queue growth reveals the header; preparation waits for the fade.
  Mute and individual queue actions show their own spinner and recover after a
  rejected command without marking every queue row busy.
- Final update-page checks after the monotonic lost-contact refinement: two passed.
- WebKit wall/readiness journeys: 15 passed. After the final localized spinner
  refinement, all six affected feedback journeys passed separately.
- Final production/offline coverage: all 16 journeys passed across an initial 13
  successes and a three-case phone rerun. The initial phone pages received a Cloud
  network proxy error before pairing; advertising loopback for this local browser
  run resolved it. Pairing, bounded phone volume, revocation and search feedback
  then passed without an application change.
- Final production build and the two repository privacy checks passed.

The initial new mute assertion retained the accessible name Mute after the
successful action had changed it to Unmute. The test now follows the same physical
button. Its complete nine-case Chromium group passed after that fixture correction.

WebKit initially could not launch because the host lacked GLES in its system
library cache. An existing user-owned GLES library was loaded and linked into the
user-owned browser runtime. The cache-only host validation was bypassed for that
local layout; browser journeys and assertions were retained. This is not a change
to the application's Chromium launch flags.

## Delivery and runtime safeguards

The actual published FLOW package was used for the source/host comparison and the
old updater caller. A sandbox run through its original maintenance caller entered
the candidate's bounded bridge successfully. The resulting plan is `update-tools`,
with only these changed host files:

- `deploy/manager/progress.html`
- `deploy/ota/maintenance.mjs`
- `deploy/ota/prepare-runtime.mjs`
- `deploy/ota/update.mjs`
- `server/ma-transport.js`
- `server/update-status.js`

The sandbox recorded only a manager restart. Display files and their inventory
stayed unchanged. Optional GPIO-reader source changes do not install that reader;
packaged public signing metadata does not replace the device's trusted key. No
display/network/audio reinstall, PD experiment or gain change was performed.

Runtime tests cover a private umask, deployment-marker permissions and fsync/rename,
an unreadable or malformed marker, real ESM production imports as the service user,
failed dependency preparation, false up-to-date health and refusal to promote a
bad runtime. The first real delivery still relies on the already installed
updater's post-activation gate; newer preflight code applies after helper upgrade.
An existing `applianceUpdates` opt-out is preserved.

## Limits and device acceptance

These are Cloud simulator, browser, protocol-fixture and filesystem-sandbox
results. They establish neither Pi latency nor physical audio continuity.

- The owner's concrete wrong-group example has not yet been supplied. The stale
  target, active drag, delayed reply and actual HTTP refusal paths are reproduced
  in tests; the original device observation remains to be checked.
- Observe the preparation fade, volume drag, mute, queue controls and header badge
  on the real 1280×800 display. An interface fade is not a new hardware-backlight
  setting.
- Check follower detach with another room playing. A playing local group leader
  deliberately refuses preparation until music is moved; uninterrupted transfer
  is not assumed.
- Check a retained local queue and the offered listening position after an ordinary
  clean restart. Resume is explicit; a deleted Music Assistant queue is not rebuilt.
- Physical-button GPIO, wake circuit, controller and EEPROM choices remain
  unassigned and unvalidated; see [the button scope](physical-button.md).
- The previous interruption and missing/invalid deployment-marker causes remain
  unresolved. Do not reproduce the power fault or equate an HTTP health response
  with physical readiness.

## Final production and package readback

The final production build retains the existing large-main-chunk advisory. The
application entry is 697,222 bytes versus 685,851 in the published FLOW package
(+1.66%). Main CSS is 245,763 versus 238,994 bytes (+2.83%). The shared client stays
247,019 bytes; the deferred settings chunk grows 0.64%. No new runtime dependency
was added. These payload comparisons and the deterministic request/render-budget
tests do not establish physical Pi frame rate or memory endurance.

Two sequential browser measurements, reversing build order for the second pass,
used the same production dependencies, 1280×800 viewport, `--disable-gpu`, simulated
playback and configured-manager response. Visualizers and service workers were off.
Each build warmed for four seconds, then settled for one second before each
eight-second paused/playing window. [Raw observations and payload sizes](performance/device-readiness-local.json)
are retained for comparison.

| Browser observation, eight-second window | Published FLOW | Local candidate |
| --- | ---: | ---: |
| Main-thread task time, paused | 9.2–10.2 ms | 11.7–17.4 ms |
| Main-thread task time, playing | 558.9–583.7 ms | 565.9–580.4 ms |
| Heap after GC, paused | 4.28 MB | 4.34–4.35 MB |
| Heap after GC, playing | 4.40–4.41 MB | 4.40–4.41 MB |
| API requests, paused / playing | 3 / 4 | 3 / 4 |

The small paused-work increase was investigated by reversing the order: it fell
to 1.5 ms of task time over eight seconds, with unchanged request counts and the
render-budget assertions still passing. The short windows do not establish a
worst-case latency or long-term memory result. No physical Pi speedup is claimed.

The final unsigned package was unpacked and checked against its complete inventory
after the documentation updates. The installed-FLOW maintenance bridge was then
repeated against that unpacked package; the bounded plan and unchanged-display
checks passed again. The archive is a local integrity test, not a signed release or
an installer to distribute under FLOW's existing version identity.
