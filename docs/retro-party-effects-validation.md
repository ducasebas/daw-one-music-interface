# Retro visual effects validation

Addition to GUI 3.29.0 SETTINGS, based on the completed settings candidate `79b3be6`. These are local results before publication. The owner approved publishing the complete expanded candidate on 13 December 2026; subsequent CI and publication evidence belongs in [release history](release-history.md). Device experiments remain outside that approval.

## Before/after browser observation

Same production build method, Chromium, 1280×800 viewport, full graphics, simulated playback and a controlled local PCM HTTP fixture. Two seconds of warm-up, then eight seconds of canvas observations. The probe counts actual canvas draws and CPU time submitting each frame, not GPU completion time or Raspberry Pi performance.

| Observation | Before | Retro candidate |
|---|---:|---:|
| Draw rate | 22.47 fps | 60.00 fps |
| 95th-percentile draw interval | 50 ms | 16.7 ms |
| Mean CPU submission per draw | 0.198 ms | 0.250 ms |
| 95th-percentile CPU submission per draw | 0.3 ms | 0.4 ms |
| Canvas backing pixels | 1280×540 | 960×383 |
| Displayed canvas | 1280×540, overshooting its parent | 1232×492, matches Now Playing |

The higher frame rate submits more CPU work per second: approximately 4.4 ms/s before versus 15 ms/s after. This is not a CPU-reduction claim. Investigation replaced 90 individual tile fills and per-vertex arrays with three batched paths, caches the background and limits pixels, bringing a preliminary 0.391 ms/frame down to 0.250 ms/frame. The Smooth/legacy budgets are lower. Real Pi frame rates, power and thermal behavior remain unmeasured.

A separate Smooth run reached 30.00 fps with a 33.4 ms 95th-percentile draw interval and a 720×288 backing canvas for the same displayed region. It ran alongside browser journeys, so CPU submission time is not compared with the isolated full-profile run.

A pixel guard checks that the canvas is painted rather than black; both captures had zero pixels below its near-black threshold in this fixture, so this is not a quantitative measure of perceived colour improvement. Before/after images were inspected separately. The owner chose an ordinary Now Playing background, not full screen.

## Checks

- Initial pure checks: 14 passed, including jitter, 90/120/150/180 BPM bass/snare input, steady/noisy signal, duplicate/stale frames, source changes and the exact presentation delay.
- Initial Chromium journeys: 12 passed after correcting a legacy CSS specificity conflict that made the canvas extend 24 px outside its parent. The assertions were retained.
- Complete final JavaScript: **795 passed**, no skips, after all application fixes. Earlier focused beat/timing, privacy and runtime-integrity checks passed 37 cases; the added input-guard and beat cases passed 19 before the final complete run. These include the exact installed host/progress baselines. Python and dependency audit were not repeated: the earlier 159 Python checks passed, the audit reported zero vulnerabilities, and Python/dependency files remain unchanged.
- Broad Chromium: **75 passed**, including all settings pages in English/Dutch, volume independence, party, header/widgets, performance, synchronization and wall journeys. A later renderer-restart guard and timing/group context reset were checked in **12 final Chromium journeys**, all passed. Application code was frozen during each acceptance run.
- A stronger resume check found that an already-sized canvas skipped initialising a new renderer's sky and coordinates. Its timer ran but the road's pixels stayed still. The focused case was observed failing, then passed after the size guard checked the renderer and cached sky too. The final resume assertion samples the road after restart; it does not rely on a running-state flag alone.
- Broader WebKit reached **47 passing cases** after fixing fixture leakage from a previous fixed-header preference into the volume setup. The volume fixture now resets its own preferences; the original assertions remain. The last shutdown journey then exposed a real, existing overlapping-input-lock race; the final rejection journey had not run yet.
- Preparation and shutdown previously saved and restored separate copies of `root.inert`, allowing one surface's cleanup to unlock another. A shared, idempotent reference-counted guard preserves the original state until all owners release. Five deterministic cases cover both release orders, inherited locks and repeat cleanup. The failed shutdown assertion was retained. **11 final Chromium and 11 final WebKit journeys passed**, covering real pixel motion after resume, reduced motion, disabled capture, synchronization, update/restart preparation and both shutdown cases. The new volume fixture also passed **7 Chromium cases**.
- Complete final production/offline suite: **16 passed**, with the actual worker enabled, repeated after the shared input-guard change. Settings, optional setup, startup media, phone remote and local wake remain available; no offline device-save claim is introduced.
- Production build passed. Main JavaScript is **858,723 bytes**, compared with 855,207 for the settings-only candidate (**+0.41%**) and 834,739 for main 3.28.13 (**+2.87%**). The existing large-chunk warning remains; no dependencies were added.
- The complete unsigned package verifies **544 files**. All **120 host files** and the complete accepted installer remain byte-identical; maintenance plan **`none`**, changed host files **`[]`**, progress refresh **`false`**. The baseline was checked with the original signing key and signed progress archive as described in the settings validation. At completion of this local validation no source push, merge, CI publication, release signature or OTA deployment had been performed. Full configured GitHub CI remains required for publication.
- Initial publication CI (`49044840556`, review head `8afb551`) passed both Node versions, six Chromium shards and offline/WebKit. Two older browser files still expected the former Display/Playback destinations and a disappearing Save button. Their assertions now follow all six display pages, Screen rest, the Volume and Bluetooth pages, and the visible disabled Save button after saving/readback. No application behavior or assertion coverage was removed. All **21 Chromium cases** in those two files passed locally against the development server before the review rerun; the complete configured CI must still pass on the corrected head and main.
- The next review run (`49045546078`, head `c6d6eda`) passed ten jobs and exposed one further stale calibration assertion: the Pi now offers reload instructions instead of a disabled native file picker. That journey retains its real text-file upload and exact saved-curve assertion, then verifies there is no native picker on the Pi, reloads the device-owned curve and checks both the success state and unchanged API data. All **53 cases in Chromium shard 1** passed locally against the development server before the next complete review run. Application code was unchanged by both CI corrections.

No live microphone/audio/Pi/PD experiment was performed. No new dependency, DSP write, amplifier gain, power negotiation or measurement opt-in is introduced. Existing settings validation is in [settings-pages-validation.md](settings-pages-validation.md); those results preceded the retro addition.
