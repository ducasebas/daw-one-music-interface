# TOUCH validation

Published preview `2026.12.03-touch.1` / GUI 3.27.3, based on installed 3.27.2 main `68b3ddf660762bb59047757d055a07185ca4ba35`. The owner approved the four browsing/volume additions and publication on 3 December 2026. [Scope](touch-browse.md) · [Approval](release-history.md).

## Evidence and bounds

Before/after screenshots and geometry are held outside the public repository. The layout baseline uses main `6f7dd3e` (3.27.1); the intervening 3.27.2 changed display-dim waiting, not these layouts. At 1280×800, with Radio and Keep playing active, the volume rail grew from 200 px to 367.9 px (about 84% wider). Step targets retain their size. The readout is 80 px wide and fits 100% and its pending indicator. The query, suggestions and keyboard occupy separate vertical bands. Music actions are at least 70 px high; history labels stay beside their icons without clipping.

The host fixture is independently pinned to installed main `68b3ddf`. All 108 host source/dependency entries, the installer body and updater units remain unchanged: the maintenance plan is `none`. Historical system-update assertions are retained. The installer still waits for actual dimming and keeps its CPU cap and settle periods.

## Completed local checks

| Check | Result |
| --- | --- |
| Complete JavaScript suite, Node 24.19.0 | 683 passed |
| Python suite | 139 passed |
| Chromium development journeys | 40 passed, including the no-mute footer and room-change regression |
| Native WebKit journeys on the completed additions | 23 passed; 2 Chromium CDP multitouch cases explicitly skipped |
| Compiled production journeys | 34 passed: all 15 touch journeys, 3 readiness regressions and 16 offline/remote journeys |
| Production build | Passed; main JavaScript 771,345 bytes, gzip about 222.60 kB |
| Production dependency audit | 0 vulnerabilities |
| Privacy and runtime-integrity checks | 17 passed |
| Whitespace / conflict-marker check | Passed |

The main bundle grew about 1.4% from LOCAL's 760.77 kB. Scroll position is stored outside React state and its browser test confirms that scrolling creates no library requests. There is no new polling, driver, resampling, gain or group-volume path. Browser results are Cloud software observations, not Pi latency, acoustic output or physical multiroom certification.

The new journeys cover slow collection/back navigation and returning from Now Playing, large item actions, Close during a pending request followed by local volume use, service errors without retries, queue-replacement confirmation, five persisted searches and Clear, rejection of stale suggestions, one-percent taps, hold repetition and the safe ceiling. Existing coverage includes two-finger mute/cancellation, source changes, newer remote mute, all six skins at 100%, unknown numeric amplifier level, MA loss, pending skip, group changes and Bluetooth handover.

Validation caught two old tests expecting the removed inline action/mute controls, and a menu/history CSS rule being overridden by shared styles. Tests now exercise the intended controls; final layout assertions check actual touch sizes and text bounds. Native WebKit uses the existing local GLES library path and disables only Playwright's cached host-requirements probe. Production pairing advertises loopback only in the test environment; device LAN selection is unchanged.

## Delivery checks

The first full review run (47145427861) passed ten jobs and caught a real footer regression in the remaining Chromium shard: its layout had been conditional on mute support, so a no-mute fallback placed the slider below the 800-pixel viewport. Layout now depends only on the wall panel, and the unchanged room-change/old-reply test also asserts visible bounds. All 40 local affected Chromium cases and 25 volume/runtime/privacy cases passed after the repair. All 23 native WebKit cases passed after the repair (two CDP-only cases skipped). Its additional header-clock test exposed a fixture race: the test now waits for the rendered queue count before advancing the clock, preserving every hide/reveal assertion. All 34 final compiled journeys passed. Both configured CI runs passed on the final review/main commits.

All eleven [review jobs](https://github.com/ducasebas/daw-one-music-interface/actions/runs/47231158807) and eleven [main jobs](https://github.com/ducasebas/daw-one-music-interface/actions/runs/47232007853) passed: 683 JavaScript and 139 Python tests on each Node 22/24, 337 Chromium journeys, 16 production/offline journeys and 12 configured WebKit journeys. Main `d1a57ebd9cce2e51827d38121273b23d20ec0d56` has the same tree as reviewed head `a08580a43dfbcc98faea7ecb17fccd921ea51e7b`.

[Publication 47232716384](https://github.com/ducasebas/daw-one-music-interface/actions/runs/47232716384) published the immutable archive, manifest and signature. The public-channel step passed at 00:48:17 UTC with commit `d1a57ebd9cce2e51827d38121273b23d20ec0d56`, release `2026.12.03-touch.1`, sequence `47232716384` and `public: visible`. The initial anonymous inventory lagged after publication; the existing retry completed successfully. No independent full archive download was added.

## Device acceptance

On 4 December 2026 the owner reported that installation succeeded. This is acceptance of the reported installation outcome; no new health readback or individual feature measurements were provided.

Real two-finger touch/mute and its one-finger fallback, local audible volume independent of the selected group, Bluetooth handover, scrolling/readability on the 7-inch panel and power stability need the owner's device check. The owner reported perfect sync after a separate fixed-48-kHz MA trial; long-term and cold-join behavior remain unobserved. TOUCH does not write those MA settings or introduce a fixed correction/rejoin loop. No live HAT write, amplifier gain change, player restart or hardware experiment was performed from this workspace.
