# LIKES candidate validation

Candidate `2026.12.18-likes.2`, based on approved3.29.12 `e682b1b`. No real music account or player was changed during these tests.

## Passed

- Linux/Node24: **827 unit tests**, zero failures or skips. This includes six new Like route/state tests and the pinned host-payload comparison: maintenance plan remains `none`.
- Chromium: **31 journeys** passed, including five Like journeys covering one request, partial account failure, a late response after a song transition, absent AirPlay metadata and the heart/partial-account feedback across all six skins after the startup overlay has closed.
- WebKit: **29 journeys passed**, including all five Like journeys and the3.29.12 grouping journeys. Two additional upstream swipe cases cannot execute there because their test driver calls Chromium-only CDP; both passed in Chromium. The WebKit command therefore exits nonzero and is not represented as a clean31-case pass. No application defect was reported by those two cases.
- The refreshed Chromium run also covers the3.29.12 atomic stop/join behaviour, multiroom, independent local output volume, skins and bar/swipe regressions. The3.29.12 playback/grouping source files are byte-for-byte unchanged against that base.
- Exact3.29.12 baseline and final candidate production builds passed. Refreshed production dependency audit: zero vulnerabilities; dependencies are unchanged.
- Against exact3.29.12, main JavaScript grew **0.59%** (1413bytes gzipped) and CSS **0.20%** (100bytes gzipped). No extra status poller, animation loop or audio capture is added.

The backend tests ran as an unprivileged user in a separate Linux simulation directory with an isolated state directory and no MA account configuration. Browser tests used this simulator through a temporary local tunnel. The initial Mac-only full-suite run encountered Linux `/proc`/helper assumptions; it is not represented as a passing Linux run. The Linux archive was cleared of macOS AppleDouble metadata before the final clean run; application code was unchanged.

The companion MA/HA workspace separately has native-shaped selection/job/matching tests, HA script-engine tests, startup/scope checks and deployment pause-preservation tests. The installer will also validate against the actually installed MA/HA interpreters before changing live files. This is separate evidence from the TuneBox UI checks above.

## Still required

- Full configured GitHub CI on the exact authorized review/main commits before merge or signed publication.
- Real Spotify/Tidal save acknowledgements, including an actual AirPlay metadata sample.
- Physical touch, remote button and listening acceptance after authorized delivery.
- No Pi CPU/temperature, power, audio sync or acoustic claim follows from simulator results.

The five-case Like run passed in both Chromium and WebKit on the3.29.12-based candidate. The six-skin check used a consistent post-reset preferences fixture and waited for the real startup overlay to close; it is a simulator layout check, not Pi acceptance.

## Review CI fixture ordering

The first review run caught an ordering race in the existing manager-restart volume journey: the simulated SSE update is rendered as a React transition, but the test released the old reply before observing the new manager. The fixture now observes the new volume before releasing that reply; the final unchanged-volume and single-request assertions remain. No production volume or grouping code changed. The original isolated journey passed five local repetitions; the ordered complete output-volume file passed three repetitions (21 cases). The final version also waits for completion of the old HTTP reply and passed all seven output-volume cases. Full review CI is required on the resulting commit.
