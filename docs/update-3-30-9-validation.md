# GUI 3.30.9 · validation

All checks were run locally in the simulator (no Pi). A simulator run cannot read a real Louder card: the result there says "not playing". The real measurement needs the owner's TuneBox. These checks are not a hardware confirmation.

- `npm test`: 849 passed, 0 failed, 1 skipped (pre-existing).
  - New `tests/tick-check.test.js` (9 tests). It covers:
    - the ALSA status and parameter parsing;
    - finding the Louder card and the player command line;
    - amplifier writes against reads and system tasks;
    - underrun and stall detection from the hardware pointer;
    - no false stall from a late timer;
    - the "nothing coincided" verdict;
    - the CPU, power and Wi-Fi causes;
    - the hints;
    - the full start, tap, stop and cancel cycle with fake timers.
  - The runtime-integrity tests pass, so the planner stays at `none` against `tests/fixtures/ota-3.28.3`.
- Chromium, `tests/browser/release-3-30-6.spec.js` (4 tests):
  - Settings → Sound: start, two taps, the snapshot status, stop, and the result.
  - API refusals: a request without the token, mark before start, 5 s, an unknown action.
  - Owner phone: the large tick button on Now Playing sends `mark`.
  - More: the short result, then Measure again sends `start`; a guest sees Start greyed.
- Chromium, broader run (one worker): settings-pages, automatic-setup, touch-regressions, release-3-30-*, release-3-28-8, remote, gui2, footer-feedback and volume-popup. 70 passed.
- Visual check (1280×800, Dutch): the panel before the start, the 150 px tap button with the counter, and the result.
- After the merge (PR #94, main `53f1c65`), main Verify `52965397947` failed one offline WebKit test (`deferred-settings`: Settings code was fetched at start by idle preloading); publication was skipped. Fix: no idle preloading in the first 10 s. Afterwards locally: `npm test` 851 passed; offline production suite 16 passed; release-3-30-5, release-3-30-9 and settings-pages 21 passed.
