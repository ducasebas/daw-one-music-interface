# Agent instructions

Standing rules for every agent (Claude, Codex) working in this repository. Past approvals and per-release scope live in [docs/release-history.md](docs/release-history.md); read it only when the history matters.

## Current state

- **Installed preview: GUI 3.28.1 SOURCES** (`2026.12.06-sources.1`, cache 104), main `bce4d3597696097d18d1bf6a9441b92edea67223`, PR #58. The owner supplied successful installer logs and matching healthy build/commit on 6 December. All review/main Verify checks passed; signed archive and anonymous channel selection were verified. Preserve the accepted source baseline in `tests/fixtures/ota-3.28.1` and every older fixture. The old updater's one-time repair worked. PD qualification still blocked Squeezelite and power setup still required MA, creating a separate recovery circle. At the owner's explicit request for immediate recovery without a software update, the existing manager saved a private backup at `/var/lib/daw-one-updater/power-recovery-p35itadl`, set all three automatic PD startup flags false, muted the local master at 5%, and restarted only the player/backend. The owner confirmed `Music Assistant: connected` and `Speler: active`. Monitoring and qualification evidence remain; no PD profile request, voltage change, fabricated proof or new software was performed. Do not re-enable automatic startup or restore a louder volume automatically. Last measured rail was 15.02 V, which is within the manufacturer's Louder HAT range of 7–26 V; why it became 15 V is not established. Audible playback and a later reboot remain unconfirmed. The owner now requests a local recovery hotfix; publication of a new version is not yet approved. [Diagnosis](docs/hotfix-3-28-1-offline-maintenance.md).

- **Published preview: GUI 3.28.0 SOURCES** (`2026.12.05-sources.1`, cache 103), main `ebe78a159bb6b1ecab453272fe22ff33148900dd`, PR #57. All eleven review and main checks passed; signed publication `47585192815` passed and the public channel selected this exact release at 23:59:02 UTC on 5 December. Independent Spotify Connect, Bluetooth and existing/local MA choices; master volume remains the local HAT. This deliberately requires system maintenance. New packages are installed only through a separately confirmed source-software job. Preserve the calm installer, historical fixtures and −9 dB channel gains. Installation, real Spotify account/output, reboot recovery and local-MA resource acceptance remain open. Post-publication notes stay local for the next authorized source update. [Scope and setup](docs/standalone-sources.md) · [Validation](docs/standalone-sources-validation.md).

- **Published preview: GUI 3.27.4 FOOTER** (`2026.12.04-footer.1`, cache 102), main `ca5f6f1af1b3b4bc90c62d5b508f354a7102f71c`, PR #56. Removes the idle Volume caption, moves useful feedback to a readable 22 px line and enlarges the percentage/return summary. The owner approved publication on 5 December 2026. All eleven review and main checks passed; signed publication and public-channel verification passed in run `47502791718`. Installation and physical readability are not yet confirmed. The accepted installed TOUCH payload is pinned in `tests/fixtures/ota-3.27.3`; preserve all historical baselines and the calm installer. Publication bookkeeping is local pending the next authorized source update. [Scope](docs/footer-readability.md) · [Validation](docs/footer-readability-validation.md).

- **Installed preview: GUI 3.27.3 TOUCH** (`2026.12.03-touch.1`, cache 101), based on the accepted 3.27.2 hotfix. The owner reported successful installation on 4 December 2026. No new health readback or feature-specific hardware acceptance was supplied. Wider footer volume, two-finger minus/plus mute with a one-finger readout fallback, shorter Radio label, clean browse headings, twelve-item touch-scroll pages and directly tappable search. Includes browse-position restoration, large item actions, five recent searches with Clear and one-percent volume steps. The owner authorized all four additions and publication on 3 December 2026. PR #55 is main `d1a57ebd9cce2e51827d38121273b23d20ec0d56`; all eleven review/main checks passed. Signed publication and the public-channel check passed in 47232716384; the channel selects this exact release. See the release history. The source planner comparison with installed LOCAL is `none`, no changed host files; preserve the historical fixtures and all calm install/GPU constraints. [Scope and sync investigation](docs/touch-browse.md) · [Validation](docs/touch-browse-validation.md). A separate manual MA trial with queue flow on / 48 kHz was reported in perfect sync; do not turn it into an automatic timing correction or change other outputs. Detailed touch/audio acceptance and button wiring remain open. The host payload is identical to the pinned 3.27.2 fixture; pin subsequent candidates to accepted TOUCH main `d1a57eb` while preserving the historical checks.

- **Previous preview: GUI 3.27.2 LOCAL** (`2026.12.03-local.2`, cache 100), main `68b3ddf660762bb59047757d055a07185ca4ba35`, PR #54. Device health confirmed this build/commit on 3 December. It retains LOCAL's independent HAT volume and extends actual dim confirmation to 12 s. The MA player controls read back Volume None / Mute None; other players remain independent. LOCAL 3.27.1 publication/CI evidence is in [release history](docs/release-history.md) and [validation](docs/local-output-volume-validation.md).

Older per-release detail lives in [docs/release-history.md](docs/release-history.md); keep this section short.

- **Previously installed on the owner's Pi:** GUI 3.26.0 · TUNE (`2026.12.02-tune.1`, main `8facf21`; [scope](docs/update-3-26-0.md)), reported installed by the owner on 2 December 2026. It was a deliberate system update (owner's choice): Bluetooth fixes and media controls, GPU on in `kiosk.sh`, safe volume level. By hand, the owner also set `arm_freq=1000` in `config.txt`. The PCM measurement stays suspended. Power dips at load bursts remain unexplained, and a buck capacitor gets warm; see [docs/hardware-next-session.md](docs/hardware-next-session.md).
- **Installs must stay calm.** Power dips at load bursts have reset the Pi at the start of installs (1–2 December 2026). The updater installs in steps: a 900 MHz CPU cap, 3 s pauses between heavy steps, extraction at `nice`/`ionice` lowest priority, and a 3 s settle after pausing music ([update-3-24-0.md](docs/update-3-24-0.md)). Since 3.25.0 the server dims the screen during an install ([update-3-25-0.md](docs/update-3-25-0.md)). Keep these steps intact when changing the updater or the install flow, and never add load during an install.
- **Updates must take the light path.** The installed updater's planner (`deploy/ota/maintenance.mjs`) chooses full system maintenance whenever a host file outside the existing updater files changes. Full maintenance has coincided with Pi resets. Never add new `deploy/ota` files, change `install-ota.sh` units or change manager dependencies without a deliberate system-update plan. `tests/runtime-integrity.test.js` compares each candidate with the published payload of the installed release (`tests/fixtures/ota-3.26.0/host-payload.json`); refresh that fixture when the installed release changes.
- **Power, 29 November 2026.** Resets during playback happened with a GaN charger on a 20 V / 3 A contract. On an Apple 90 W supply (90 W contract) it ran for hours, but at 18:29 the red LED flashed fast during the heavy phase of an update, with no music playing. On 30 November a 275 Hz INA228 log showed no load rise before an install failure (7.9 W maximum, about 1.3 A at 5 V). The leading explanation is now an SD-card hang during the post-`npm ci` flush rather than 5 V overload; see the hardware notes.
- **Storage.** Since 1 December 2026 TuneBox runs from a new 128 GB card, cloned from the old 8 GB 2018 card. The old card hung during large writes after downloads (watchdog resets on 30 November and 1 December), and the owner keeps it as a fallback. Details and read-only checks are in [docs/hardware-next-session.md](docs/hardware-next-session.md).
- **Amplifier.** Channel gains are both −9 dB, and the EQ is zero or cuts only. Do not raise gain or change headroom or power limits based on wattage.
- **Hardware confirmations.** INA228 VBUS voltage-sense wiring was confirmed on 20 November 2026. Still open: the cursor is visible on cold start; there is no 5 A cable/source confirmation; phone pairing has not been checked on the real home Wi-Fi.
- The owner chose GPU on (29 November 2026, confirmed 2 December). Since 3.26 `deploy/kiosk.sh` itself has no `--disable-gpu`, and the updater reapplies the choice after system maintenance. If v3d hangs return, set `KIOSK_GPU=false`. Popups follow `docs/popup-style.md`. True shuffle remains a proposal (`docs/true-shuffle-proposal.md`).

## Approval per update

The owner requires explicit permission before pushing or publishing updates (established 2026-11-13; earlier blanket authorization does not override it).

- Local edits, builds, tests and read-only checks are authorized within the requested task.
- Prepare changes locally, complete the relevant tests, then present the concrete changes and validation results.
- Do not push commits, publish GitHub releases, trigger OTA publication or deploy an update without the owner's explicit approval for that update. Approval for one version never carries over to the next.
- An approval covers that update's review branch, required CI and fixes within its scope, merge and signed preview publication after the full configured CI passes. It never authorizes live hardware experiments or physical confirmations.
- Record each new approval (date, the owner's words, scope) and the published commit in `docs/release-history.md`, not here.

## Workflow

Follow [docs/development-workflow.md](docs/development-workflow.md). Preserve before/after evidence, keep simulator and Pi measurements distinct, and check safe volume gestures, local/group audio independence, offline recovery and update progress when affected. Before publishing, notify the owner and collect remaining improvement points. Run the full available GitHub CI before merge/publication; report blocked checks honestly and never call them passed. A preview publication is not physical acceptance.

## Working with several agents

- One agent per branch at a time (`codex/...`, `claude/...`). Do not edit another agent's open branch without the owner asking.
- Hand over through the repository: scope in a `docs/*.md` scope file, results in a `docs/*-validation.md` file, approvals in the release history.
- Green CI on the exact commit decides readiness, whichever agent built it.

## Hardware and safety constraints

- Never invent hardware confirmations. The INA228 VBUS voltage-sense wiring was physically confirmed by the owner on 20 November 2026; any other wiring or hardware confirmation still comes only from the owner.
- PD: no live PD experiments, arbitrary voltages, 5 V selection, hard resets or forced 5 A. Requests stay fixed 20 V at documented current targets, each separately confirmed on the device; above 3 A requires 5 A cable confirmation. A stored 3 A offer does not prove a 5 A offer exists.
- Preserve legacy strict-100 W and exact-profile policies, cable confirmations, idle/audio/update gates, the interruption journal and opt-in startup policies.
- Keep the HUSB238 ISET startup profile (closed = original 1.25 A) distinct from the verified I2C request.
- Do not provoke the unresolved Pi/display power interruption.

## Privacy

The repository and its releases are public. Never commit personal correspondence: emails, letters, drafts of messages to third parties, chat transcripts, quotes or summaries attributed to named people, contact details or personal email addresses. Refer to outside parties by role ("the manufacturer"), not by personal name. The owner's name appears only in `LICENSE`. Drafts the owner asks for go in the chat or a scratch file, never in the repository. `tests/privacy.test.js` enforces this in CI; do not weaken it to make a file pass.

## Product decisions

- The splash artwork is made by the owner in Canva; do not change it.
- Manual installs pause music; scheduled installs wait for idle.
- Connection choices are additive (Wi-Fi/Ethernet/Bluetooth and Music Assistant may coexist). Optional sound/sync wizards never become mandatory for basic setup.
