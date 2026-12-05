# FOOTER validation

Local GUI 3.27.4 candidate, based on accepted TOUCH main `d1a57ebd9cce2e51827d38121273b23d20ec0d56`. Review, required CI, merge and signed preview were explicitly approved on 5 December 2026. [Scope](footer-readability.md).

## Layout evidence

At 1280×800 the accepted baseline has a 367.9 px volume rail, an 80 px readout and a 13 px caption. Its percent sign was 18 px, or 14 px at 100%. The candidate removes the idle caption, uses a separate 22 px feedback line and keeps a minimum 20 px percent sign. At 100% the number is 30 px and fits the same 80 px box. The rail remains 367.9 px wide and does not move when feedback appears. Footer return/track/artist text is 22/24/20 px.

Tests inspect rendered bounds in all six skins, in English and Dutch, with pending, mute and unknown-level states. Long player errors scroll in a 22 px bottom line without covering controls; local volume remains usable during the error. No browser route or hardware write is introduced by this feedback. Before/after screenshots and geometry are held outside the public repository and use simulated fixture data.

## Completed local checks

| Check | Result |
| --- | --- |
| Complete JavaScript suite | 684 passed |
| Compiled Chromium journeys | 34 passed: 33 affected UI journeys and one production/offline wall journey |
| Native WebKit journeys | 31 passed; two Chromium CDP multitouch cases explicitly skipped |
| Production build | Passed; main JavaScript 771,689 bytes |
| Accepted TOUCH host comparison | Maintenance `none`; all 108 host entries, installer body and units unchanged |
| Whitespace / conflict markers | Passed |

The main bundle increase is about 0.05% from TOUCH. There are no new dependencies, polling loops or per-frame React updates. No Python/host helper changed, and no new Python or dependency-audit result is claimed here. Full configured GitHub CI remains required before merge/publication.

The checks caught the old, more-specific 100% font rule, overflow when the larger percent sign first met the 80 px readout, and WebKit intrinsic sizing that left a compact plus button 4 px beyond the footer. The final CSS fits the enlarged percent sign and explicitly fixes compact readout width. Existing safety and error-handling assertions were retained. Fixture selectors follow the optional Save control, the existing Unavailable translation and the visible artist node.

## Device acceptance

The owner accepted the TOUCH installation and overall feel before this correction. FOOTER is prepared locally; actual 7-inch readability remains an owner review. No Pi power, audio, grouping, GPIO, DSP, PD or driver experiment was performed. Publication was separately approved for FOOTER on 5 December 2026; live hardware experiments remain outside that approval.
