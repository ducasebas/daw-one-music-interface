# LOCAL volume validation

Published `2026.12.03-local.1` (GUI 3.27.1, cache 99), based on accepted READY `f5e985dd834b3ea476c393e2172eee1a9d14fa4d`. PR #53 merged as `6f7dd3ecca2dca3fba6c4ea1cc6d6eedff86f57f`, with the same source tree `b96a9168754b1d3cd25d4ee4c7cef30d321b9fe8` as reviewed head `34c679101be217123f9928a1fdb48b7f1ce538de`. Review and signed preview publication were authorized on 3 December 2026. No direct device test has been authorized. [Scope and host-update plan](local-output-volume.md).

## Configured CI and publication

All eleven review Verify jobs passed in [47089221610](https://github.com/ducasebas/daw-one-music-interface/actions/runs/47089221610), followed by all eleven main jobs in [47090159618](https://github.com/ducasebas/daw-one-music-interface/actions/runs/47090159618): 667 JavaScript and 139 Python cases on each of Node 22/24, 322 Chromium cases across eight shards, 16 production/offline and 12 configured WebKit cases. Production audit found no vulnerabilities. The first review exposed a test-fixture connection reset during rapid child restarts; the final fixture drains manager/IPC connections before stopping the child, while unexpected socket errors still fail. Product behavior and assertions were retained.

[Publication 47090909206](https://github.com/ducasebas/daw-one-music-interface/actions/runs/47090909206) passed signing, immutable-asset publication and its public-channel check, which selected this exact release with `public: visible` at 11:06:42 UTC. The unchanged `checkChannel` selector was also run from the Cloud workspace against anonymous public metadata and the existing verification key; it selected this exact commit/release/sequence with `public: visible`. Only manifests/signatures were downloaded for that check, not another archive. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-6f7dd3ecca2dca3fba6c4ea1cc6d6eedff86f57f). Physical installation remains unobserved.

Checks completed in the Cloud workspace on 3 December 2026:

| Check | Result |
| --- | --- |
| Complete JavaScript suite, Node 24.19.0 | 667 passed |
| Complete Python suite | 139 passed |
| Chromium volume, room and preparation journeys | 27 passed |
| Chromium fixed-input setup success/error journeys | 2 passed |
| Native WebKit room/local-volume journeys | 13 passed |
| Native WebKit fixed-input setup success/error journeys | 2 passed |
| Compiled production/offline journeys, including phone pairing and volume | 16 passed |
| Production build | Passed; main bundle 760.77 kB, gzip 219.65 kB |
| Installer shell syntax and whitespace checks | Passed |

Browser runs cover the final UI changes; the subsequently added host startup/rollback guards are included in the complete final JavaScript/Python runs and configured CI above. No Pi latency, temperature, power, acoustic level or actual systemd ordering was measured.

## Functional evidence

The reported baseline showed a selected virtual group, local endpoint volume 12, remote endpoint volume 100 and displayed volume 100. Equivalent anonymized fixtures now distinguish a local amplifier level from a selected group's/player's level. The ordinary wall and phone volume routes use only the local ALSA lane. Tests cover disconnected/read-only MA, missing inventory, concurrent room/setup jobs, pending skip, group changes, held/queued volume, a restarted manager, source identity, a mute superseding stale increases, limits and the raw-103 unity ceiling. No room/group API can send a volume/mute command; remote levels of 100 do not violate TuneBox's own ceiling.

The fixed-input transaction is checked to lower the local master first, address only the PCM-identified physical Squeezelite endpoint, reject external volume redirects, verify saved MA controls and leave output at 0. Failed setup retains usable local controls. Startup tests restore the last saved level within the current ceiling, preserve mute, choose 0 for absent/invalid state and refuse to release local playback after an unsuccessful bounded check. Manual rollback to a manifest lacking local amplifier controls is refused after fixed-input setup.

ALSA reads confirm the driver's integer state. They are not an independent measurement of the actual register/audio output. The real HAT control was only read (range 0–127, raw 103); no live volume write or MA settings change was performed.

## Runtime and maintenance

The installed-release comparison retains the historical 3.26 → READY light-path assertion. It separately requires a deliberate `system` plan for the exact seven LOCAL source/dependency changes, with unchanged updater units, timer and installer body. The new startup unit orders ALSA restore and amplifier preparation before both local player units; the GUI waits for its bounded attempt but can still start after a failed guard. Normal master writes are paced at 120 ms minimum; mute adds no pacing delay. Wall dragging retains one request in flight and the latest pending intent. These are software bounds, not Pi performance measurements. PCM suspension, GPU choice, DSP/channel gains, power limits, the 900 MHz install cap and the existing calm install stages remain unchanged.

The first local WebKit attempt was blocked before browser launch by the host GLES inventory check. The rerun used the existing native WebKit/GLES runtime with that cache-only probe disabled; all browser assertions ran. The first production phone journey reached a Cloud proxy error on the machine's private address. The complete production suite then passed with the test-only advertised address set to loopback. Neither workaround changes the product's browser flags or home-network address selection.

## Remaining device checks

After separately approved delivery: confirm the new startup dependency on the actual player unit, the one-time fixed-input setup at minimum output, low-level volume/mute with the virtual group selected, preservation of the external digital source, MA loss/reconnection, Bluetooth handover and actual audible level after a cold boot. Confirm device-service maintenance and recovery on the Pi. Software fixtures and a signed preview cannot certify those observations.
