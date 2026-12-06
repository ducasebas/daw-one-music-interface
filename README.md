> **Published preview: GUI 3.28.0 SOURCES**, `2026.12.05-sources.1`, cache 103. Use Spotify Connect or Bluetooth without an external Music Assistant server, or install MA on an eligible Pi. First start and Settings offer independent choices; navigation and playback buttons follow the selected input. Volume always controls the local HAT. All eleven review/main checks, signed publication and public-channel verification passed. This is a deliberate device-service update; optional packages and Spotify's owner-supplied software require separate confirmation. Installation, real account/audio and co-hosting acceptance remain open. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-ebe78a159bb6b1ecab453272fe22ff33148900dd) · [Setup and limitations](docs/standalone-sources.md) · [Validation](docs/standalone-sources-validation.md).

**Installation issue, 6 December:** SOURCES stopped at the system check; TOUCH 3.27.3 remains installed. Follow-up diagnostics found that failed PD qualification blocks the local player, so MA cannot find TuneBox even though its server answers. The local 3.28.1 repair honors explicit manual installation with local silence proof, keeps scheduled checks and PD protection strict, and includes a one-time tool repair for the old updater. It is not published. [Diagnosis and validation](docs/hotfix-3-28-1-offline-maintenance.md).

> **Published preview: GUI 3.27.4 FOOTER**, `2026.12.04-footer.1`, cache 102. Readable volume/status feedback, larger percentage and return-to-music text, with the same wide slider. Approved on 5 December 2026; all eleven review/main checks, signed publication and public-channel verification passed. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-ca5f6f1af1b3b4bc90c62d5b508f354a7102f71c). Installation and physical readability remain to be confirmed. [Scope](docs/footer-readability.md) · [Validation](docs/footer-readability-validation.md).

> **Installed preview: GUI 3.27.3 TOUCH**, `2026.12.03-touch.1`, cache 101. Wider volume rail; hold − and + to mute, or tap the percentage. Scroll through larger library pages, with clean titles and directly tappable music suggestions. Retains the 3.27.2 dim fix and independent local volume. Also restores browse position, adds large music actions and five recent searches with Clear, and uses one-percent volume steps. All eleven review and main checks passed. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-d1a57ebd9cce2e51827d38121273b23d20ec0d56). Signed publication and public-channel verification passed. The owner reported successful installation on 4 December 2026; detailed touch/audio acceptance remains open. [Changes and sync trial](docs/touch-browse.md) · [Validation](docs/touch-browse-validation.md).

> **Previous preview: GUI 3.27.2 LOCAL**, `2026.12.03-local.2`, main `68b3ddf`. Waits for the real screen-dimming ramp before installation. Device health confirmed this version on 3 December. [Dim hotfix](docs/hotfix-3-27-2.md).

> **Previous preview: GUI 3.27.1 LOCAL**, `2026.12.03-local.1`, cache 99. Volume and mute control only this TuneBox amplifier, including without Music Assistant or during another action. Bluetooth audio and the paired webremote use the same local master; MA retains music, queues and groups. After installation, choose **Finish local volume setup** once; output starts at 0. All eleven review/main checks passed; the signed release is selected by the public OTA channel. This includes the documented device-service refresh; physical Pi acceptance remains open. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-6f7dd3ecca2dca3fba6c4ea1cc6d6eedff86f57f) · [Scope and system-update plan](docs/local-output-volume.md) · [Validation](docs/local-output-volume-validation.md).

> **Previous preview: GUI 3.27.0 READY**, `2026.12.02-ready.1`, cache 98. Shared install/restart/shutdown preparation, room-bound commands, pending feedback, queue/room header activity and optional continuation after reboot. The owner confirmed installation and smooth update progress on 3 December. [Changes](docs/device-readiness.md) · [Validation](docs/device-readiness-validation.md).

> **Published preview: GUI 3.17.0 · FLOW**, `2026.11.25-flow.1`, cache 74. Transparent, roomier header; larger floating widgets and song text; recommended smooth graphics; smooth seeking without React frame commits; adjustable visualizers; named phones and song radio. Includes local playback recovery and a guarded post-update restart. All six review and main checks and signing/channel verification passed. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-0f6df75eab680b019539771b537521cad6e5d162) · [changes and settings](docs/update-flow.md) · [validation](docs/update-flow-validation.md). Native higher DAC rates remain queued separately. Physical Pi acceptance remains open.

> **Published preview: GUI 3.16.6 · UPDATES**, `2026.11.25-updates.1`, cache 73. GUI-only updates retain unchanged system services. A small repair path refreshes updater/page files, including the first upgrade through the existing updater. Maintenance shows fixed step labels, retains safe failure details and stops scheduled replay after an interruption. Includes automatic local amplifier pause when Music Assistant disconnects, a simpler outage message without volume controls and an explicit connection test. Reconnecting never resumes local audio automatically. [Scope](docs/update-3-16-6.md) · [validation](docs/update-3-16-6-validation.md). All six review and main Verify jobs passed, followed by signing and public-channel verification. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-6ecd80f3ad5d511ba501863443532bd6b834929f). Physical Pi acceptance and restoration of the temporary maintenance opt-out remain unconfirmed.

> **Published preview: GUI 3.16.5 · ROOMS**, `2026.11.24-selection.1`, commit `a7700b5e9eb2ce25d73bba867fa957d0a5d3d20e`, cache 72. Keeps the chosen control room across app/OTA restarts, defaults to TuneBox on a new Pi boot and removes the extra footer loading ring. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-a7700b5e9eb2ce25d73bba867fa957d0a5d3d20e) · [scope](docs/hotfix-3-16-5.md) · [validation](docs/hotfix-3-16-5-validation.md). The owner reported a successful GUI-only installation on 25 November; final API and maintenance-setting readbacks are pending. The reset during the earlier full maintenance attempt remains unexplained.

> **Previous preview: GUI 3.16.4 · INTEGRITY**, `2026.11.24-integrity.1`, commit `69222be1c4f5df732e5910664412f6785cd324d4`, cache 71. Adds verified atomic host-file replacement, startup/stop/recovery checks and live display-controller validation; also preserves newer settings edits during a slow Save. Includes all 3.16.3 interface/local-meter work. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-69222be1c4f5df732e5910664412f6785cd324d4) · [scope and recovery](docs/hotfix-3-16-4.md) · [validation](docs/hotfix-3-16-4-validation.md). Complete host-helper changes need the appliance refresh if automatic maintenance is disabled. [Amplifier checks](docs/hardware-next-session.md) remain deferred.

Device activation was confirmed on 24 November: `/api/health` reports GUI 3.16.4 and the published commit, the updater exited successfully and the boot time stayed unchanged. The earlier unexpected reboot cause remains unresolved.

Earlier release notes follow; their unverified hardware observations describe those earlier dates. The INA228 voltage-sense connection was confirmed on 20 November. Current approval/publication records are in [release history](docs/release-history.md).

> **Earlier GUI 3.9.2 · HOTFIX**, `2026.11.19-update-flow.2`, at `f3a7e37a0fb22e9dd47e332bb84d944bdf62bc15`: room-measurement sweep detection in reverberant rooms, robust SNR, missing-dB tip and an optional 6 dB louder retry.

> GUI 3.9.1 · UPDATE FLOW, `2026.11.19-update-flow.1`, at `d7e96962f83f70db4568e0d3a23f4f801432b559`. Manual install works while Music Assistant is offline if the local audio output is silent; the Install button always responds; Now Playing explains when the power setup keeps the player stopped; clearer Music Assistant errors; the measurement installer makes its state directory writable.

> GUI 3.9.0 · REMOTE, `2026.11.19-remote.1`, at `6fb1406b3359f8523299f906fed16cabe7ee51e2`. Adds a [phone remote control](docs/remote-control.md) (pair once by QR code; play, pause, skip, search and volume over the home network), a full-height volume rail on the 1280×800 Now Playing screen, tap-to-step volume, clearer update names and [room measurement fixes](docs/room-measurement.md).

GUI 3.8.3 · PD QUERY, `2026.11.18-pd-query.1`, at `ffc0be8801584c83170e3f22ec0db0ca75f04caa`. Includes the [HUSB238 source-query repair](docs/pd-source-query.md) and [clearer setup, Developer organization, visible waiting and cursor corrections](docs/usability-and-cursor.md). The previous readback remains 25 W active / 60 W offered; 100 W availability is not established. [Validation and physical limits](docs/usability-validation.md) are recorded separately.

**Published GUI 3.8.2 · PD60**, `2026.11.18-pd60.1`, at `2cdb40149c52a3fcb7301ee229cf22d9aaf6ca9b`: verified signed preview with [offered 20 V setup](docs/pd60-setup.md) and [test evidence](docs/pd60-validation.md). Installation/physical PD acceptance is unobserved here.

# DAW TuneBox v1 — Raspberry Pi streaming amplifier prototype

**GUI 3.8.1 · PD (`2026.11.18-pd.1`), approved for signed preview publication.** Adds a separately confirmed 20 V / 5 A request with readback, qualified opt-in startup and clear INA228 VBUS setup guidance. Normal monitoring remains read-only. The owner approved publication on 18 November 2026; availability is gated on the full Verify/signing workflows. Physical power negotiation and VBUS wiring remain unverified. See [the patch guide](docs/pd-100w-patch.md) and [test evidence](docs/pd-validation.md).

**Published GUI 3.8.0 · POWER (`2026.11.17-power.1`):** signed preview at `007be01baa693a577e33f1fc46d8bbc8c3666207`, with public signature, archive inventory and channel selection independently verified. Adds separate Adafruit INA228 consumption and HUSB238 PD-contract cards, offered profiles, linked low-capacity warnings and monitoring controls. The owner reports a 25 W contract and missing consumption; actual registers and INA228 VBUS continuity remain unverified. See [power setup](docs/power-monitoring.md).

**GUI 3.7.1 · DSP (`2026.11.17-dsp.1`): owner-approved for signed preview publication on 17 November 2026.** Negative ALSA values such as `-3` dB were interpreted as command-line options because DSP writes omitted the `--` separator. The correction covers EQ cuts, channel headroom, failed-change restoration and local amplifier standby/restore. Five native GNU argument-parser tests reproduce the previous failure and verify the correction; the affected DSP, automatic-sound, Bluetooth and measurement tests pass. This is a software result; a successful DSP Save/readback on the owner's HAT remains to be confirmed. See [the DSP repair and device check](docs/dsp-controls.md#gui-371-negative-db-arguments).

**Previous signed preview: GUI 3.6.0 · CONNECT (`2026.11.15-connect.1`).** Approved on 16 November 2026 and [published as a signed preview](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-cbb7a7e64a78cfb96dad9d07953e05e969d7edaf). The public signature, complete inventory and OTA selection were independently checked; Pi installation and physical acceptance were not observed here. Larger header symbols and album art, Music Assistant suggestions inside the touch keyboard, more source filters and favorites are included. The optional phone-to-TuneBox Bluetooth receiver starts muted, uses on-device code confirmation and keeps the local volume ceiling. USB room measurement now imports UMIK/REW text calibration, checks for a real complete sweep, records a flat baseline and separately verifies applied DSP. See [Bluetooth setup and acceptance](docs/bluetooth-receiver.md), [measurement](docs/room-measurement.md), [security review](docs/security-review-2026-11-15.md) and [candidate validation](docs/connect-validation.md).

**GUI 3.7.0 · SETUP (`2026.11.16-setup.1`): owner-approved for signed preview publication on 17 November 2026.** First start offers independent, combinable connection choices and optional Music Assistant, Sound & DSP and synchronization wizards, all reopenable in Settings. Automatic local DSP uses a saved baseline and bounded genre/fallback voicing; USB microphone synchronization measures and saves output/group-specific timing. Manual installs pause the intended playback with named-group confirmation; scheduled OTA waits for idle. The owner retains the Canva splash. Availability in [signed preview releases](https://github.com/ducasebas/daw-one-music-interface/releases) is gated on successful Verify/signing workflows. The local browser/native test restrictions and unobserved physical Pi/microphone acceptance are described in [validation](docs/setup-validation.md). See [the implemented flows and limitations](docs/setup-automation.md) and [remaining controls proposals](docs/next-controls.md).

The YouTube Music wizard checks the actual Music Assistant source, hands account setup to Music Assistant on another device, selects a player and sets up silent video with per-track timing. Video requires explicit consent and can follow the exact YouTube recording ID supplied by MA. Google cookies/passwords stay in Music Assistant. See [setup and practical limits](docs/youtube-music.md).

This release also includes the performance work: the playback clock updates its own small control, healthy live status no longer competes with periodic HTTP snapshots, unchanged update status no longer rerenders its consumers, and wall navigation avoids full-screen transition captures. Settings, setup, the test bench and YouTube load separately, with static chunks retained for first-use offline access. Paused local meters stop renewing PCM analysis. See [performance work and validation](docs/gui-performance.md).

Additional refinements in GUI 3.6.0 include drag-only volume pickup, larger +/- targets, normal spectrum-label typography, optional speaker setup and a warm starting curve without positive boost. The owner has deferred the reported Rivo interruption during TuneBox switch-off; it is not claimed fixed. Physical account, audio/video sync and Pi acceptance remain separate from software tests. The [development workflow](docs/development-workflow.md) records the owner's pre-OTA feedback/approval step and recurring performance checks.

**GUI 3.5.0 · MULTIROOM (`2026.11.13-multiroom.1`), approved for preview publication on 14 November 2026.** Rooms now uses the actual Music Assistant players, compatible groups, per-room/group volume and confirmed queue transfers. DSP controls reload when the connection or PIN session becomes ready, a remote wake clears manually entered screen rest, and video artwork retains mute in full screen. See [multiroom behavior and validation](docs/multiroom.md). The preview becomes available after Verify and signed publication pass; installation and physical acceptance on the owner's Pi remain separate steps.

Local checks and remaining device work are recorded in the [validation report](docs/multiroom-validation.md).

The [OTA review and Pi acceptance guide](docs/multiroom-ota.md) covers publication checks and the first device test. Wait for confirmation of signed publication before choosing **Check for updates** on the Pi.

At startup, an idle TuneBox can ask to join music already playing on Rivo. Rivo keeps its queue and group leadership; declining sends no player command. The native Music Assistant Squeezelite provider can briefly interrupt playback when rebuilding a group stream, so a seamless cold-start join is not promised. Keeping the endpoint grouped during local standby avoids a new membership change on wake.

**Previous release: GUI 3.4.2 · DSP (`2026.11.13-dsp.1`).** Equalizer On/Off follows the actual ALSA driver labels. The Louder TAS5825M reports `0 = On`, `1 = Off`; the previous presets assumed the opposite. Flat, Soft and Restore defaults now use the named state. Thermal, clock and channel fault controls use their actual driver names. See [DSP setup and verification](docs/dsp-controls.md).

**GUI 3.3 · MUSIC:** Designed for the 1280 × 800 touchscreen: direct track/queue playback, centred music navigation, larger controls, smoother silent meters, full screen keyboard, automatic Wi-Fi scanning, grouped settings and linked notifications. English is standard; Dutch uses **Speelt nu** and **Ruimtes**.

Browser translation, password/save/fill, permissions, native pickers, selection, browser shortcuts and external windows are handled as one appliance layer. **Existing app-only OTA installations need one complete device refresh after this release installs** to apply Chromium policy and the kiosk/display helpers. Pause music, then run:

```bash
sudo bash /opt/daw-one/deploy/update-appliance.sh --check
sudo bash /opt/daw-one/deploy/update-appliance.sh --apply
```

The full refresh verifies the installed release, retains the virtual console while hiding boot text, bounds boot logs and enables signed maintenance of this host layer in later OTA releases. It preserves network, Music Assistant configuration, PCM export and audio routing. The private signing key stays off the Pi. See [what changed, installation and YouTube sync plan](docs/appliance-update.md).


DAW TuneBox v1 aims to turn a Raspberry Pi 4 into a dedicated streaming-amplifier controller with a premium **touchscreen interface with a 16:10 wall profile and retained 1280 × 400 legacy profile**, Music Assistant playback integration and clearly modelled standby, display and safety states.

**Current release: a runnable software prototype with simulation and optional live hardware controls.** The owner has confirmed Music Assistant/Squeezelite playback through a Louder HAT Plus (TAS5825M) on a Pi 4 and the named Equalizer On state. Automated tests cover the interface and software control paths; sustained playback, enclosure cooling, power delivery and electrical protection still need hardware validation.

![TuneBox Now Playing — simulated playback, not a hardware measurement](docs/images/now-playing-simulation.png)

*Current software screenshot using simulated playback and conceptual artwork; no Louder HAT is connected.*

## GUI 3.2.4 · STARTUP — animated WebP and reliable update display

**Earlier build: `GUI 3.2.4 · STARTUP` / `2026.11.12-startup.1`.** The four-second splash now uses a 1280 × 800 animated WebP by default. Its compact export is 439 KB; MP4/WebM remain reserves, with Still/Off and automatic Pi 3/reduced-motion policies retained. Replay starts afresh and the animation is available offline.

Production testing reproduced the Pi's `media error 4`: the service worker tried to cache HTTP 206 video byte ranges and turned a successful network response into an error. Video/range requests now bypass that cache. An independent kiosk unit also stays running when OTA restarts the backend; the trusted installer migrates older units with a backup.

The owner has confirmed the real PCM spectrum and a first signed OTA activation to GUI 3.2.3. The kiosk dependency and quiet-boot configuration have been repaired on that Pi. A physical cold boot and WebP playback on the Pi remain to be confirmed for this release.

**[Release notes, actual findings and hardware acceptance](docs/startup-reliability.md)**. The first post-publication check exposed an additional discovery issue: GitHub listed an older release first. The trusted updater now ranks verified signed sequence numbers rather than list position; existing devices need that helper repair once.

## GUI 3.2.3 · TOUCH — settings, wake and larger audio controls

**Touch release: `GUI 3.2.3 · TOUCH` / `2026.11.12-touch.1`.** Settings uses a 5 × 3 topic grid, a fixed Save/Cancel bar and the persistent playback footer. All settings → Now Playing and the footer provide a clear return route, with Save/Discard/Stay for unsaved edits. A single checkbox change activates Save; cancelling no longer leaves a phantom DSP edit.

The wall volume dial is 112 px; PCM spectrum/meters have larger views in Audio & DSP and Now Playing. The Wi-Fi header uses measured signal arcs, with the percentage in its details. The adjustable volume ceiling is persisted and enforced by TuneBox; increasing it never changes the actual player volume. Local sleep/wake events now bypass Music Assistant in live mode. Browser text/image gestures are suppressed outside editable fields.

Splash Animation now overrides the automatic still policy and changing presentation preferences does not replay the splash unexpectedly. Playback diagnostics report source, renderer, media time and decoded frames. The owner has confirmed a working real PCM spectrum on TuneBox; real Pi wake, splash and OTA acceptance checks remain to be recorded for this release.

**[Release notes and the OTA / Pi acceptance sequence](docs/touch-refinement.md)**.

## GUI 3.2.2 · OTA — readable runtime dependencies

**OTA foundation: `GUI 3.2.2 · OTA` / `2026.11.12-ota.1`.** OTA preparation now normalises runtime read/traverse permissions after dependencies install under the updater's private umask. Without this, the unprivileged application cannot read the new `node_modules` and activation can roll back. An offline npm fixture reproduces the failure and verifies the correction, including executable files and external symlinks. The root-installed updater needs one manual installer refresh before the first OTA transaction; an application update cannot replace trusted root helpers.

**[OTA and PCM commissioning](docs/ota-pcm-setup.md)**. A signed release, pinned public key, active timer and an observed device transaction are separate requirements. PCM remains an optional local Squeezelite reader; an unconfigured reader is not a failed audio decoder.

The first real Pi activation exposed a local HTTP socket failure after successful npm preparation. The trusted updater now uses a fresh, bounded native connection for backend checks and records useful failure details in its journal. That helper needs a one-time refresh alongside `local-http.mjs`; the already signed GUI 3.2.3 can then be installed from Settings → Updates. Its public signature and archive checksum have been independently verified against the owner's pinned project-key fingerprint.

The PCM installer also reads the original systemd command instead of Squeezelite's tokenised `/proc` arguments. This fixes detection returning only the first MAC byte and prevents writing a broken MAC/server/debug command into the export drop-in.

## GUI 3.2.1 · SPLASH — new TuneBox cold start

**Splash release: `GUI 3.2.1 · SPLASH` / `2026.11.12-splash.1`.** The owner-created TuneBox / DUTCHAUDIOWORKS animation now fills the 1280 × 800 wall screen: four seconds, 30 fps, muted, with the warm lower-edge glow. H.264 MP4 is tried first; a decode or playback failure retries VP8/WebM before the still-image fallback. The large Canva export is retained under `design/brand`.

**[Release notes, verification and Pi installation](docs/splash-update.md)**. A source commit and manual package are separate from an active, signed OTA release.

## GUI 3.2 · SETUP — device settings, diagnostics and room measurement

**Setup release: `GUI 3.2 · SETUP` / `2026.11.11-setup.1`.** Fifteen visible settings topics, explicit Save/Cancel/defaults, six-digit PIN, touch Wi-Fi/phone setup, repeatable first-start wizard and Music Assistant server/player setup. A local MA install is offered only after a capacity check; your NUC connection is retained until explicitly changed.

**[How every feature works, Pi update commands and remaining hardware tests](docs/setup-update.md)** · **[USB microphone measurement and selectable listening targets](docs/room-measurement.md)** · **[OTA activation](docs/ota-updates.md)** · **[Software validation](docs/setup-validation.md)**.

Sensors includes CPU/case temperature, lux, actual brightness, fan/RAM/network/power status, software/hardware details and up to four chosen home widgets. Developer adds bounded debug capture, report download, history and update/rollback access. Unknown physical readings stay unavailable. Room measurement keeps the measured baseline, offers Neutral/Warm/Bass/Vocal/Quiet/Custom targets and genre-based suggestions, then requires a separate confirmation for supported Louder DSP changes. The USB measurement worker is optional and requires verified physical routing.

[Open the simulator locally](http://localhost:5173/?gui=2&screen=1&display=hdmi-development&panel=wall-16-10) after `npm ci` and `npm run dev`. Browser simulation never emits a real sweep, creates a Wi-Fi access point or installs a local MA server.

![GUI 3.2 settings overview — software simulation](docs/images/setup-overview.png)

![Selectable listening targets — software simulation; no physical measurement](docs/images/setup-targets.png)

## Earlier GUI 3.1 · TOUCH — real-screen ergonomics

Separate **Screen rest** and **Power off** controls: screen rest keeps music running; confirmed power off darkens the panel and shuts down the Pi. The intended off state is a clean software halt with the supply connected. Pi 4 GPIO3 wake needs appropriate EEPROM configuration and wiring that does not hold the shared sensor I²C clock low; see the new setup guide.

The owner has the interface running on the Waveshare 7inch DSI LCD (E). This update adds a larger playback bar, screen-filling rest views, instant wake feedback and full-height settings categories. **English is now the default; Dutch is selectable in Settings → Language.** Music First branding is removed; CSS plus a transparent cursor theme suppress the DSI pointer and need physical confirmation.

[Update the Pi and see implementation limits](docs/touch-update.md) · [Help translate TuneBox](docs/translations.md) · [Validation record](docs/touch-update-validation.md).

The optional installed display service controls actual DSI brightness, with manual/automatic lux modes and a configurable screen timeout. Quiet boot and first-frame splash reveal need a physical reboot test. Sensors have their own large page. The real PCM visualizer requires Squeezelite export; Video Artwork now plays manually linked local MP4/WebM files. Automatic online video matching and an activated signed OTA channel still require separate integration/setup.

![GUI 3.1 Now Playing — software simulation, not a hardware photograph](docs/images/touch-now-playing.png)

## GUI3.0 · WALL — approved exterior and new screen profile

**[D1 material build-up and nominal 3D fit](docs/design/fit-d1.md): 176 × 110 × 45 mm prototype envelope**, using the existing touch glass, a birch-plywood/walnut shell and an aluminium rear plate. Pi and HAT sit side by side. The nominal check covered 31 CAD/reserved objects and 66 solid intersection operations with zero unexpected overlaps. Mounting, the complete harness and physical tests remain open.

**Downloads:** [three-sheet A3 PDF](docs/design/fit-d1.pdf) · [CAD package (our geometry and reference envelopes)](docs/design/fit-d1-cad.zip) · [open-back CAD illustration](docs/design/fit-d1-cad-preview.png) · [check report](docs/design/fit-d1-check.json). The complete generated D1 files and reproduction scripts are published; this is a fit prototype, not a manufacturing release.

**Mechanical workflow, 10 November: [approved visual direction and design sequence](docs/design/design-workflow.md)**. Work from the render to materials, then internal fit/dimensions, then mounting and a complete fit prototype. The [C1 layout and manufacturer sources](docs/design/wall-mechanical-c1.md) are retained as a packing study; its enclosure size and construction are not approved design decisions.

The chosen exterior is a wall-mounted enclosure with **wooden sides, a black glossy front and a top standby button with LED ring; no physical volume knob**. The [approved render](docs/design/wall-product.md) establishes appearance. The narrow warm-coloured edge does not establish a metal profile, and final enclosure dimensions follow the material and fit work. Selected screen: **Waveshare7inch DSI LCD (E), manufacturer SKU29112**, matching the owner-supplied1280×800, ten-point-touch, optical-bonding product description. Native1280×800 /16:10 is confirmed for the project. The cover-glass drawing gives170.18×104.20mm; the delivered revision remains part of the fit check. Old1280×400 installations retain their existing profile by default.

**[Open the new wall display locally](http://localhost:5173/?gui=2&screen=1&display=hdmi-development&panel=wall-16-10)** · **[Wall hardware simulator](http://localhost:5173/?gui=2&lab=1&panel=wall-16-10)**. Start with `npm ci` then `npm run dev`. Six skins, larger touch controls, screen-rest clock/date/widgets/sunset/glow/Now Playing/black, and a paged notification centre share the existing backend and safety logic. Real Wi-Fi quality is optional through the device manager; unknown measurements stay unknown.

**[Release notes, exact Pi profile/install commands, Safari demo and hardware acceptance checklist](docs/wall-hardware-test.md)**. Look for **GUI3.0 · WALL /2026.11.07-wall.1**. Black rest mode draws black pixels and does not claim physical backlight-off. Newsletter is informational, not a connected feed. This commit does not certify hardware or solve the earlier black-screen issue.

## Try the simulator locally on Mac — recommended

Run the React interface and Node backend directly on macOS. **No VM, Codespace, SSH tunnel or Music Assistant server is required for simulation.** The owner reports this local Mac workflow works; this is not Pi hardware validation.

Install **Node.js 24 LTS** (the project minimum is 22.12), npm and Git. This repository is public. With GitHub CLI installed:

```sh
git clone https://github.com/ducasebas/daw-one-music-interface.git
cd daw-one-music-interface
npm ci
npm run dev
```

If GitHub CLI is missing, install it with `brew install gh` if you already use Homebrew, then sign in with `gh auth login`. Alternatively clone with Git using your existing GitHub authentication; GitHub CLI is optional.

Open one of these links **after the server starts**:

| Preview | Local development URL |
| --- | --- |
| GUI 2.0 and hardware simulator | [Open test bench](http://localhost:5173/?gui=2&lab=1) |
| Standalone responsive GUI 2.0 | [Open product](http://localhost:5173/?gui=2&product=1) |
| Exact 1280 × 400 display, centred/letterboxed | [Open display preview](http://localhost:5173/?gui=2&screen=1&display=hdmi-development) |
| Simulator shortcut | [Open demo entry](http://localhost:5173/demo.html) |

Use a full-screen browser for presentation. Skins and settings belong to the browser/origin where you save them. Switching from Codespaces or port 5173 to port 3001 does not transfer local storage automatically.

For a subsequent session:

```sh
cd daw-one-music-interface
npm run dev
```

For updates, stop the dev server with Ctrl+C, then run:

```sh
git pull --ff-only
npm ci
npm run dev
```

Frontend changes hot-reload; restart after backend/environment changes. If an old Codespaces tunnel occupies local port 5173, stop that tunnel first. Open the port actually printed by Vite.

For a production demonstration, stop the development server first:

```sh
npm run build
npm start
```

Open [production simulator](http://localhost:3001/?gui=2&lab=1) or [production display](http://localhost:3001/?gui=2&screen=1&display=hdmi-development). Rebuild after frontend changes. Stop either local server with **Ctrl+C**.

Local execution uses your Mac, not Codespaces compute. Separately **stop any running Codespace** from GitHub to stop its compute usage; closing Safari or a tunnel does not stop it. Stopped Codespaces still retain storage.

## Optional cloud simulation

[**Start TuneBox in GitHub Codespaces**](https://codespaces.new/ducasebas/daw-one-music-interface)

Open forwarded port **5173**, then append `/demo.html` or `/?gui=2&lab=1`. The repository is private: reviewers need repository access and their own Codespace. This is not an anonymous hosted demo.

If Safari downloads the forwarded address instead of displaying it, the local Mac workflow above avoids the web forwarding path. An alternative is GitHub CLI forwarding from **Mac Terminal**, while the app remains running in the Codespace:

```sh
gh codespace ports forward 5173:5173 -c YOUR_CODESPACE_NAME
```

Then open [the locally forwarded simulator](http://localhost:5173/?gui=2&lab=1). The cloud app still consumes Codespaces compute. Keep port visibility Private and do not publish mutation APIs as a workaround.

## Project name

**DAW TuneBox v1** is the current product name. **DAW ONE** is the earlier name still present in the interface, startup artwork, repository name, package, installation paths and systemd services. They refer to this same project. Existing names such as `/opt/daw-one` and `daw-one.service` remain valid; this documentation update does not migrate installed systems or replace branding assets.

## Product goals

- A focused Now Playing experience with touch, mouse and keyboard controls.
- Music Assistant integration for an external player, metadata and queue.
- Six skins, shared design tokens, saved custom themes and automatic switching.
- Display sleep independent of audio activity, with standby and presence behaviour.
- One shared application state model for the product, simulator and future hardware adapters.
- A Raspberry Pi OS Lite kiosk deployment with health checks, logs and recovery instructions.
- Physical amplifier control only after revision-specific electrical and fail-safe validation.

The intended prototype combines a Pi 4 with 2 GB RAM, the selected Waveshare7inch DSI LCD (E),1280×800 display and a **Sonocotta Louder Raspberry Pi HAT**. The exact Louder variant and board revision must be confirmed; older notes mentioning “Louder HAT Plus” do not establish the selected model.

## What Music Assistant does

Music Assistant provides the music library and controls supported audio players. TuneBox supplies the product interface and device behaviour through a React frontend and Node backend; it does not embed the Music Assistant interface as an overlay.

```text
TuneBox browser UI ↔ TuneBox Node backend ↔ Music Assistant server ↔ audio player
                              ↕
                    shared device/safety model
                              ↕
                  simulated hardware (current)
```

Music Assistant needs a separately configured server and a working player. The browser itself is not the audio player. Connecting a server does not automatically validate every button, player capability, video source or physical amplifier.

## Current status

| Area | Implemented | Remaining validation |
| --- | --- | --- |
| Product UI | Now Playing, queue, settings, touch/rotary volume and six skins | Final target display, accessibility and physical touch checks |
| Themes | Shared tokens, local custom themes, day/night and state switching | Readability on the final screen |
| Virtual device | Shared state machines, scenarios, sensors, physical-button/LED preview, modules and timestamped events | Actual button, LED driver and sensors |
| Safety | Simulated fault latching, watchdog and denied enable for unverified/faulted hardware | Independent physical disable, controller firmware and electrical tests |
| Music | Mock playback, MA adapter/fixtures; owner-reported MA 2.10.9 and Pi-jack playback | Stable track changes, reconnect and measured multiroom sync; live browsing/artwork/queue edits |
| Video Artwork | Local video upload, per-track start/end alignment, shared screen delay, drift correction and one full-screen decoder | Physical Pi decoding and audiovisual timing; automatic matching and YouTube as a separate source |
| Startup | Animated WebP, MP4/WebM reserves and offline still | Final Pi startup/decoding checks; Pi3 profile intentionally static |
| Deployment | Pi/ARM64 VM installer, experimental Pi3 profile; owner-reported HDMI kiosk | Undervoltage, cursor stutter, cold boot, recovery and final DSI/touch |
| Local Mac | Owner reports GUI 2.0 runs directly on macOS; previous UTM rehearsal is historical | Physical Safari interaction review and real Pi validation |

Software simulation does not certify physical safety, sound quality, latency or output power. Phase 5 hardware validation is **not complete**. See [recorded test evidence](docs/validation.md) and [hardware verification blockers](docs/hardware.md).

## Start in Codespaces or locally

Use **Node.js 22.12 or newer** and npm.

```sh
npm ci && npm run dev
```

Open **http://localhost:5173** locally, or the private forwarded **5173** port in Codespaces. The devcontainer can install dependencies and start the app automatically. Vite proxies backend requests to loopback port 3001. A `.env` file, Music Assistant server and hardware are unnecessary for simulation.

For subsequent starts use `npm run dev`; stop it with **Ctrl+C**. Frontend changes hot-reload. Restart after backend or environment changes.

Production preview:

```sh
npm ci
npm run build
npm start
```

Open **http://127.0.0.1:3001**. Production serves the built frontend; rebuild after changing it.

| Browser path | View |
| --- | --- |
| `/` or `/?lab=1` | Product case with separate test bench |
| `/?product=1` | Standalone responsive product |
| `/?screen=1&display=hdmi-development` | Fixed logical 1280 × 400, centred and letterboxed |
| `/?screen=1&display=dsi-production` | Native 1280 × 400 production layout |

HDMI development requires no DSI display. Both display modes use the same components, themes, APIs and playback state.

## Try the complete virtual device

1. Open the test bench. In **Controls**, select the **Playback** scenario and run it to establish a verified *simulation*.
2. Test play/pause, next/previous, seek, volume and mute. Simulation emits no real audio. Toggle Video Artwork and inspect its mock timing/manual offset.
3. Change skins or save a custom theme in Settings, then reload to check persistence.
4. Exercise standby, presence wake and display timeout. Display sleep preserves simulated audio; standby stops playback.
5. Inject temperature, power-good, amplifier or heartbeat failures. Inspect **Modules**, **States** and **Events** for transitions, enable/mute requests and reasons.
6. Restore sensor inputs and acknowledge faults. Acknowledgement leaves the amplifier off and verification revoked; run Playback again for a fresh verified simulation.

The top-of-case button and LED ring are simulated. Speaker indication requires safe simulated enable, active playback and nonzero/unmuted preview volume. L/R meters remain unavailable without actual signal telemetry.

The bench and product share the same backend state; this is not a separate demo. **Product only** opens a separate tab while the bench remains available. Settings and simulator controls use swipe pages, arrows and page pickers; narrow screens may reflow.

Settings remain editable during backend outages, but device commands require a connection. Offline telemetry is unknown, not proof of a safe live device. Production supports offline shell reload after a successful visit; development does not install that service worker.

## Safari on Mac, iPhone and iPad

Use the private Codespaces 5173 HTTPS URL while signed into the authorized GitHub account. Landscape gives more room for the product layout. Test navigation, playback, settings persistence and simulator scenarios.

For a local VM, follow the [Mac/UTM guide](docs/mac-vm.md) to access its loopback service through SSH. A host browser can provide a sharper preview than a scaled UTM window. Physical Safari, Pi graphics and touchscreen behaviour require their own checks; Linux Chromium/WebKit automation is not equivalent.

## Test and continue development

```sh
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:ui
npm run test:offline
```

Optional second browser engine:

```sh
npx playwright install --with-deps webkit
npm run test:webkit
```

The historical touch-volume release passed **73 Node tests**, the full **40-case Chromium UI suite**, **19 targeted WebKit GUI/volume journeys**, **5 production/offline tests**, and the production build before publication. WebKit runs on Linux; actual iPad/Pi hardware and a real Music Assistant server remain separate validation. The 3 November publication-maintenance run passed 78 tests on each of Node 22 and 24, 41 Chromium journeys, 5 production/offline tests and the build. Dates, environment and limitations are in [validation.md](docs/validation.md).

Node coverage includes playback transitions/reconnection, protocol fixtures, End-Sync edge cases, themes, deployment policies and safety scenarios. Browser coverage includes layout, controls, persistence, offline behaviour and startup recovery.

```text
src/                 React product, themes, startup and test workbench
shared/              Shared contracts, device/safety logic, playback and End-Sync
server/              Simulation API, Music Assistant adapter and diagnostics
tests/               Domain, integration, scenario and browser tests
deploy/              Installer, kiosk, systemd units and inert hardware examples
docs/                Setup, API, verification, operations and evaluation plan
.devcontainer/       Codespaces setup and private browser preview
.github/workflows/   Automated checks
```

Keep new hardware adapters behind the shared model and deny physical enable until verification is recorded. Do not build a second disconnected simulation.

## Raspberry Pi and VM installation

Choose your target: [Pi 3 B+ experimental prebuilt installation](docs/pi3-experimental.md), [Pi 4 first-run installation](docs/pi-first-run.md), or [ARM64 UTM guide](docs/mac-vm.md). Install [system-wide Node/npm](docs/node-runtime.md) on the Linux target first. Raspberry Pi OS Lite uses a minimal Cage/Wayland/Chromium kiosk. VM installation explicitly uses `--target vm`; automatic detection rejects unknown boards.

On an installed system:

```sh
sudo /opt/daw-one/set-display-mode.sh hdmi-development
sudo systemctl enable --now daw-one-kiosk.service
cd /opt/daw-one
npm run doctor
```

Switch to `dsi-production` only when preparing the corresponding screen. The switch changes kiosk configuration, not boot wiring or hardware verification.

Doctor checks HTTP/assets and installation prerequisites; it does not prove visible pixels, audible output or electrical safety. Use `npm run doctor -- --require-ma` to require a live Music Assistant transport connection. Local guides are available at `/docs/` and `/opt/daw-one/docs/`.

See [display modes](docs/display-modes.md) and [Pi operations/recovery](docs/raspberry-pi.md). Early Linux boot concealment, physical backlight gating and persistent VM resolution are not certified by the application splash.

## Live Music Assistant setup

Follow [Music Assistant setup](docs/music-assistant.md). Configure the server on the backend, select a player explicitly and enable controls only when ready; live control defaults to read-only. Connecting does not automatically start playback or change volume. Installed systemd configuration uses the documented system paths, not merely a repository `.env`.

Verify real metadata, queue updates, volume/mute, play/pause, reconnect and seek where the selected player supports it. A successful connection alone is not an audio or complete-interface acceptance test.

## Sonocotta development sample

We would like to evaluate a Louder HAT and produce a reproducible integration guide, honest test results, issue reports and a short demonstration. A development sample would allow the physical audio work that simulation cannot validate.

Read the [evaluation plan and draft sample request](docs/sonocotta-evaluation.md) for manufacturer questions, staged acceptance evidence and proposed deliverables. The owner reports that Sonocotta agreed to provide a development sample; receipt and the delivered revision are not yet confirmed. No endorsement or completed HAT validation is implied. A demonstration video is optional for initial outreach; screenshots and a clear explanation are also suitable. The repository is MIT-licensed and prepared for publication; its GitHub visibility still needs to be switched from private to public. See the [publication review](docs/publication-review.md).

## Next concrete tasks

1. Review the refined GUI 2.0 skins on the target screen. Use Settings → Skins: Reference Dark, Minimal Dark, Warm Bronze, Champagne Gold, Cinematic and Nerd Mode now have distinct materials/presentation and shared SVG controls; Nerd adds real available simulation diagnostics.
2. Complete daily-use interaction states: empty/loading/failure, clear command outcomes, accessibility and responsive/low-resource checks.
3. Connect Music Assistant on the NUC for real library/search/artwork/favourites/queue operations and Spotify/Tidal discovery workflows. Current example content is not that integration.
4. Make the owner-reported Squeezelite/Rivo group playback reproducible; measure delay/drift, track changes and recovery. The UI grouping example itself is not a live grouping control.
5. Validate Pi kiosk, DSI/touch and supported audio on real hardware; confirm the Sonocotta Louder SKU/revision and documentation.
6. Implement and measure controller, power and mute protection before permitting physical amplifier enable. Real Video Artwork matching/embedding remains separate work.

Additional references: [API/protocol](docs/protocol-and-api.md), [hardware release gate](docs/hardware.md), [validation history](docs/validation.md).

## Troubleshooting

- **Blank/unavailable page:** start `npm run dev` and use port **5173**. Port 3001 may serve an older production build. The loading shell and React error boundary expose startup failures.
- **Latched amplifier fault:** restore simulated inputs, acknowledge, then run a fresh Playback scenario. Refreshing the browser does not clear backend faults.
- **No startup animation:** reduced-motion intentionally uses a still. Otherwise animated WebP uses MP4/WebM reserves and a logo fade if unavailable; **Replay startup** does not reboot or enable hardware.
- **Private guide inaccessible on GitHub:** use the installed app's `/docs/` page or local files.
- **No sound in simulation:** expected. Real sound requires a configured Music Assistant player and validated audio hardware.

## GUI 2.0 preview

**Touch volume:** Settings → General → Volume control selects a wide touch slider or circular dial. Both support keyboard/fine steps, larger touch targets and commit on release; the interface separates preview/pending values from confirmed player volume. The choice persists locally. GUI 1.0 keeps its earlier reference control.

**Check the running version:** the GUI 2.0 header and testbench show **GUI 3.1 · TOUCH** plus Git revision when available. Hover for build details. Missing or mismatched backend release information is flagged. If the marker is absent, the new frontend has not loaded. After pulling, restart the server and reload; production also requires a rebuild. The old display-r3 string is only a diagnostics marker.

Open **`/?gui=2&product=1`** for the new music-first interface, or **`/?gui=2&lab=1`** to keep the shared hardware workbench visible. The existing GUI remains available. Simulation Discover/library content is labelled as example data. In live MA mode, GUI2 now loads actual library/search results and artwork through the shared backend. Rivo grouping is a visual example, not a connected player. See [preview, SVG icons and skin contribution guide](docs/gui-2-preview.md).

## Available Pi hardware and image status

The available board is a **Pi 3 Model B+ (1 GB)**. An explicit [experimental Pi 3 mode](docs/pi3-experimental.md) now supports a Mac-built release bundle, static artwork and reduced effects. It has owner-reported basic Pi-jack/HDMI operation, with unresolved power, cursor and playback reliability issues. Pi3 B+/Pi4 are now automatically detected. There is **no flashable TuneBox OS image**.

## Review and participation

See the [owner-reported Pi/audio field test](docs/field-test-2026-11-01.md), [optional audio bench setup](docs/pi-audio-bench.md), [publication review](docs/publication-review.md), [security boundaries](SECURITY.md), [contribution guide](CONTRIBUTING.md) and [asset/dependency notices](THIRD_PARTY_NOTICES.md). The project’s own software and documentation use the [MIT licence](LICENSE). Dependencies and separately identified assets retain their own terms. The owner has confirmed permission to publish the supplied reference/startup images; see the notices.

## Automatic Pi setup and hardware proposal

The installer now detects Pi3 B+ (lightweight, prebuilt-only) or Pi4 automatically. A local Music Assistant server is optional and offered only after a conservative Pi4 resource/health check; never on Pi3. See [co-hosting policy and install options](docs/local-music-assistant.md). The [I/O layout](docs/hardware/io-layout-proposal.md) is unverified source material; read [its review](docs/hardware/io-layout-review.md). The [boot-flow proposal](docs/boot-flow-proposal.md) is for discussion before skins/boot/autoplay implementation.

## Boot flow — GUI 2.9

Open **Opstartcontrole** in the product header or Settings → Startup. Nine checks, timestamped transitions, simulation inputs and saved optional **simulated** cold-boot radio share the existing runtime. Live host/MA observations are distinguished from unavailable hardware. See [implementation and test steps](docs/boot-runtime.md). Real PD/backlight/fan control and live autoradio remain blocked pending verified adapters; the current Pi3 profile retains static branding.

![GUI 2.9 startup checks — explicitly simulated](docs/images/startup-checks-simulation.png)

## Optional real sensors

PCT2075 (bus 1 / 0x37) and TSL2591 (0x29) can feed separate real temperature/lux telemetry into the backend and Opstartcontrole. Installation is explicit; stale/error values are unknown and never grant amplifier enable. See [sensor setup and limitations](docs/sensors.md).

## Live Music Assistant library

GUI 2.12 connects albums/artists/tracks/playlists/radio, search and cover art to MA in live mode. Play/Next/Add actions respect read-only/player/volume policy. This is not Spotify’s personalised Discover feed or complete queue editing. See [API evidence, resource bounds and actual-server verification](docs/music-library.md). Temperature display is filtered and rounded; raw telemetry and safety permissions are unchanged.

## GUI 2.14 · Setup and updates

Settings → Setup provides swipeable network, Music Assistant, player, headphone-test and sensor pages. Settings → Updates shows versions and signed release notes, real download progress, an automatic/notify/paused policy, timezone-aware windows and confirmed rollback. Local development labels all privileged device actions as simulated and uses the same action protocol, policy and transaction logic.

During initial Pi installation, choose `--updates auto`, `--updates notify` or `--updates skip`. A single public project key is bundled with signed release packages once the maintainer configures GitHub signing. No per-device private key is needed. The independent local progress page remains available while the application backend restarts.

See [signed OTA setup and recovery](docs/ota-updates.md) and the [first-run wizard](docs/first-run-wizard.md). Signing setup and physical Pi update/rollback validation are still required; simulation results do not certify hardware.

## GUI 2.15 · Real PCM visualizer

Now Playing can show stereo dBFS meters or a 16/32-band spectrum from the local Squeezelite PCM export. There is no fake signal fallback. Measurement is globally switchable in Settings → Audio analysis and stops without visible demand or during display sleep. It requires the optional native reader and a VISEXPORT-enabled Squeezelite; ALSA routing and amplifier permissions remain unchanged. See [installation, source accuracy and limits](docs/audio-analysis.md).
