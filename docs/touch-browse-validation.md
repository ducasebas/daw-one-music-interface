# TOUCH validation

Candidate `2026.12.03-touch.1` / GUI 3.27.3, based on installed 3.27.2 main `68b3ddf660762bb59047757d055a07185ca4ba35`. Local preparation only; no review branch, release or OTA was pushed for this update. [Scope](touch-browse.md).

## Evidence and bounds

Before/after screenshots and geometry are held outside the public repository. The baseline uses main `6f7dd3e` (3.27.1); the intervening 3.27.2 changed display-dim waiting, not these layouts. The same 1280×800 browser fixture has active Radio and Keep playing. Its baseline rail was 200 px wide. The final rail measures 367.9 px (about 84% wider), while step targets retain their size. The readout is 80 px wide, including a fitted 100% value and its pending indicator. Query, suggestions and keyboard must occupy separate vertical bands. Browser evidence is not Pi touch latency, acoustic output or real multiroom synchronization.

The fixture for source maintenance is independently pinned to installed main `68b3ddf`, not the earlier UI screenshot. It compares all 108 host source/dependency entries, installer body and updater units; the plan is `none` with no changed host files. Historical system-update assertions are retained.

## Completed local checks

| Check | Result |
| --- | --- |
| Complete JavaScript suite, Node 24.19.0 | 679 passed |
| Distinct Chromium journeys across the affected suites | 89 passed |
| Distinct native WebKit journeys | 25 passed; 2 Chromium-only multitouch cases explicitly skipped |
| Compiled production journeys | 25 passed: all 9 new touch journeys plus 16 offline/remote journeys |
| Production build | Passed; main JavaScript 764,827 bytes, gzip 220,899 bytes |
| Production dependency audit | 0 vulnerabilities |
| Public-repository privacy check | 2 passed |
| Whitespace / conflict-marker check | Passed |

The main bundle grew about 0.5% from LOCAL's 760.77 kB. The existing paused-render/request-count and playback-clock regression journeys passed. These are Cloud software observations, not measurements on the Pi. No Python or host helper changed, and no new Python run is claimed for TOUCH. Node 22 and the full configured GitHub CI remain required after the owner authorizes a review push.

Coverage includes native Chromium two-finger mute, early cancellation, source changes and a newer remote mute; the 100% readout in all six skins, queued request feedback, temporary unknown numeric level, independent local volume during MA loss/skip/group changes, Bluetooth handover binding, direct search selection, touch scrolling without accidental playback, source-filter cursors and the unchanged host payload. Mute remains usable when the numeric readout is temporarily unknown. WebKit exercises the one-finger/keyboard fallback; actual multitouch injection is Chromium CDP and is not misreported as a WebKit or physical-panel observation.

Before the final runs, checks caught stale title/Radio expectations, a settings fixture that did not follow Save confirmation, and readout overflow at 100%. The fixture now models acknowledged settings without replacing its MA state with the simulator's state. The narrow readout fits three digits and keeps its indicator out of the number's width. Earlier logs are preserved outside the repository; the final cases above passed. Native WebKit uses the existing local GLES library path and disables only Playwright's cached host-requirements probe. Production pairing advertises loopback only in the test environment; device LAN selection is unchanged.

## Device acceptance still open

Real two-finger touch/mute and the one-finger fallback, local audible volume independent of the selected group, Bluetooth handover, actual scrolling/readability on the 7-inch panel and power stability need the owner's device check. The owner reported perfect sync after the separate fixed-48-kHz MA trial; long-term and cold-join behavior remain unobserved. No live HAT write, amplifier gain, MA timing correction or player restart was performed from this workspace.
