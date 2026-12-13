# Settings pages validation

Candidate: GUI 3.29.0 SETTINGS (`2026.12.12-settings.1`, cache 117), based on main `1d2674a` (3.28.13). The observations below record local implementation and validation before publication. The owner approved the complete expanded candidate on 13 December 2026; subsequent CI and publication evidence belongs in [release history](release-history.md).

These observations describe the settings-only candidate saved as `79b3be6`. The later owner-requested retro addition, combined bundle size, expanded tests and final package are recorded in [retro-party-effects-validation.md](retro-party-effects-validation.md).

## Reproduction and behavior

At 1280×800, Chromium's emulated touch input (CDP) starting on the former Bass slider changed it from 0 to +4 during a vertical scroll. The page scrolled from 1265 to 1375. With the new settings control, a comparable vertical swipe left Bass at 0 while the page scrolled from 132 to 242. Regression checks also require Save to stay disabled and no DSP request to be sent. This reproduction is browser evidence, not a physical Pi touch trial.

The native range remains accessible for keyboard and assistive adjustment. Its pointer surface waits for horizontal intent and changes relative to the starting value. Pointer cancellation restores the starting value. An additional WebKit mouse test found that releasing outside the rail before capture left a stale gesture; window-level release/cancel cleanup fixes that, with current callbacks held in refs. The test now deliberately scrolls away from a slider before adjusting it again.

The 29 settings pages each have an explanation and a single purpose. Navigation and Save/Cancel have fixed rows; the scrolling hint has its own row. Legacy numeric links retain their IDs; new attention links fall back to their category in the older desktop interface. Leaving a subpage with staged edits requires save, discard or stay. Restoring defaults affects the current page. Pending DSP writes prevent conflicting EQ edits while the independent master-volume lane stays separate; newer ordinary preference edits retain the existing acknowledged-draft rebase.

Guided room setup includes the optional microphone calibration file. The physical panel has no native file chooser: upload through the existing computer interface and reload in the microphone step. Continuing from that step saves its profile before measurement. Invalid files retain the previous curve. Profile loading is visible and retryable. Audible sweeps and DSP application keep their existing separate confirmations; tests use simulated hardware and do not play or record real audio.

## Checks

- Complete JavaScript run: **780 passed**, no skips. The last application changes after that run only adopt the same range component for developer timing and legacy brightness; their browser reruns are listed below.
- Python: 159 passed. No Python or root-helper changes.
- Production dependency audit: zero vulnerabilities; dependency manifests unchanged.
- Broad Chromium coverage completed in partitions: 63 cases in the first partition plus its 22 remaining cases; 73 in the second plus its 24 remaining cases; all 29 power cases in the final focused suite. These cover the selected 30 files, including volume independence, shared-room playback controls, setup, widgets, performance, legacy desktop, wall and YouTube.
- Final focused Chromium: **83 passed** (including all 29 power cases). Final focused WebKit: **54 passed**. Both include the outside-release fix, disabled-ancestor handling, old desktop route fallback and clear bypassed/custom sound states.
- The new journeys visit every settings page in English and Dutch, check fixed actions, no horizontal overflow, control coverage, header separation, save/cancel, optional calibration upload, failure/retry, custom/bypassed EQ, per-page reset and cancelled gestures. Chromium injects touch input; WebKit covers real mouse release/drag and keyboard access.
- Last leaf-component checks: **8 Chromium and 8 WebKit passed**. They cover developer timing swipes, readable scrolling hints, all 29 pages in both languages, the legacy reference interface and timing/video behavior. The application was frozen during these checks.
- Complete production/offline suite: **16 passed**, with the actual service worker enabled. First-time lazy settings and optional wizards load after an offline reload; device saves remain disabled. Startup media, phone remote and local wake behavior also pass.
- Production build passed. Main JavaScript is 855,207 bytes versus 834,739 bytes for main `1d2674a`: **+2.45%**. The pre-existing large-chunk warning remains; this is below the workflow's 10% investigation threshold. Existing bounded-work/performance cases passed in the broad suite; Pi timing and frame rates remain unmeasured.
- Final focused privacy, route, release and runtime-integrity checks: **40 passed** after staging all new files. Whitespace validation is clean.

Existing journeys now follow the new page destinations and expect a disabled fixed Save button after success, rather than a removed button. Test harness corrections preserve their behavior checks: compiled entry failures are intercepted as well as development imports; mocked UI suites block the worker so cached responses cannot bypass fixtures; remote tests use the configured origin; software-version checks use the current release label. The separate offline suite retains the real worker. Heading-moon and Screen rest navigation controls are selected by their actual header/navigation roles.

## Baselines and limitations

The accepted 3.28.3 host inventory remains the installed-helper baseline; later main releases use the same host payload. Every historical inventory and complete installer fixture remains unchanged. Its source-only inventory has 118 entries and deliberately excludes the two generated progress assets. A separate immutable `progress-assets.json` records those two hashes: their archive was verified against the original Ed25519 key (SPKI SHA-256 `eef81b919977f70e399cb36ceaa5a1e77e278f4c913306f647c3724d37eb39ab`) and signed 3.28.2 release, then matched byte-for-byte to accepted 3.28.3, main 3.28.13 and the candidate build. The complete unsigned package verifies **541 files**. All **120 host files** and the complete installer are unchanged; maintenance plan **`none`**, changed files **`[]`**, progress refresh **`false`**. No system refresh is required by this payload. The installer timing and load controls are unchanged.

At completion of local validation, no source branch, merge, signature or OTA publication had been requested. Main's release file was read again and still reported 3.28.13. The later approval is recorded in the release history. Full GitHub CI remains a release gate; local results do not replace it.

Browser fixtures do not establish physical touch accuracy, acoustic response, microphone calibration accuracy or Pi frame rates. No live PD, gain, routing, speaker or firmware experiment was performed. The existing original-volume/readback behavior and automatic-sound make-up from main remain; this change adds no louder default.
