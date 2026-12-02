# GUI 3.26.0 · TUNE

Release `2026.12.02-tune.1`, service-worker cache 96. Builds on [3.25.0](update-3-25-0.md), installed on the owner's Pi.

On 2 December 2026 the owner listed a set of wishes and asked for one combined update ("voeg dit allemaal samen en maak 1 grote update!"). Asked whether the Bluetooth fixes and media controls should wait for a separate system update, the owner chose **"Alles in één, zware route"**: one update that includes host files.

## This is a deliberate system update

The installed 3.25.0 planner will choose **system maintenance** for this release, not the light update-tools refresh. That is the owner's choice. `tests/runtime-integrity.test.js` pins the exact host files that change, so nothing else slips in:

| Host file | Why |
|---|---|
| `deploy/bluetooth/agent.py` | Allows the generic A2DP service `0000110d`. Without it BlueZ refuses the audio stream, also from an approved device. Reports the device's media player status. |
| `deploy/bluetooth/audio.mjs` | `--volume=none`: TuneBox is the only volume control. BlueALSA warnings go to the journal instead of being discarded. |
| `deploy/bluetooth/control.py` | Media controls: play, pause, next and previous for the connected, approved device. |
| `deploy/install-bluetooth.sh` | D-Bus rule so the audio player (`dawbluetooth`) may talk to `org.bluealsa.TuneBox`. `StateDirectory=bluealsa`. Only blocking faults stop an install; the latched idle "Fault Clock" no longer does. `rfkill unblock` at install. New `--refresh` mode. |
| `deploy/install-manager.sh` | Runs `install-bluetooth.sh --refresh` during system maintenance. It exits at once where the receiver was never installed, installs no packages, and changes no radio or pairing state. |
| `deploy/manager/bluetooth.mjs` | Unblocks the radio before switching the adapter on. Says which step failed. New `media()` command. |
| `deploy/manager/root-adapter.mjs` | Routes `bluetooth-media`. |
| `shared/bluetooth.js` | Validates `bluetooth-media` (`play`, `pause`, `next`, `previous` only). |
| `deploy/kiosk.sh` | GPU on in the host script itself (owner: "zeker weten gpu aan!"). |

`deploy/update-appliance.sh` is unchanged on purpose: the legacy bridge tests pin its body.

`deploy/ota/update.mjs` (updater-only) applies the GPU choice again after system maintenance. Without that step, maintenance rewrote `kiosk.sh` with `--disable-gpu`. This step only takes effect from the next install, because the installed 3.25.0 updater runs this one. For this install the host `kiosk.sh` already has no flag.

**The install rules still apply.** The installed updater installs in steps: a 900 MHz CPU cap, pauses, lowest-priority extraction, and the screen dimmed to 5 %. Install with the Apple supply, music paused, and the screen otherwise idle. The power dips at load bursts are still unexplained, and a capacitor on the 5 V buck gets warm: see the [hardware notes](hardware-next-session.md).

## What changes for the owner

**Bluetooth** (all found by debugging on the owner's Pi on 2 December 2026; the owner applied each fix by hand first):
- Sound arrives. Two causes: the agent refused `0000110d`, and D-Bus refused the audio player.
- Play, pause and skip work from the TuneBox footer while Bluetooth is the source.
- The device's own volume buttons do nothing. TuneBox sets the volume within its saved ceiling.
- Starting Bluetooth unblocks the radio (Raspberry Pi OS soft-blocks it) and names the step that failed.
- On Now Playing the instructions sit behind a question mark.
- The texts speak of a device (phone, tablet or computer), not only a phone. The wizard shows Close and Done once a device is connected, not "Finish later".
- Shorter texts; the wizard fits the screen.

**Volume:**
- **Safe level.** The slider drags freely up to a safe level (default 60 %). Above it the volume only goes up one step at a time with +. A held + also stops at the level.
  - A marker shows the level, and the level turns orange above it. A notice explains why the drag stopped.
  - A drag that starts above the level can only go down.
  - The setting is "Slide volume freely up to" under Playback: 30 to 80 %, or No limit.
- **Compact footer.** Outside Now Playing the footer has no tiny slider. It shows large − and + buttons (steps of 2, hold to repeat) with the level between them.
- **Volume control after Bluetooth.** After Bluetooth, the local player's volume could disappear: Music Assistant's `players/get` reported no volume while its player list did. TuneBox now takes the volume from the player list for its own player. This also unblocks starting music, which needs a known volume.

**Other:**
- **Track radio.** A tap on the lit switch stops track radio. The current song keeps playing and the radio's queued songs are removed. If Music Assistant still keeps a radio source, the song restarts without radio at the same position.
- **Restart from the power dialog works.** It sent no confirmation, so the manager refused it ("Confirm restarting this TuneBox"). This was broken since 3.22.
- **Now Playing look.** The choice between Clean and With widgets is in one place, under Display, with the widget choice below it. It is no longer repeated under Skins.
- **Wizards:**
  - Larger text: 23 px body, 30 px headings, 64 px buttons.
  - Long explanations shortened (19 texts).
  - The Wi-Fi wizard shows its current connection as one row.
  - The connection wizards fit on screen to within 15 px.
- **Cursor.** The cursor stays hidden over popup backdrops.
- **Keyboards.** Keyboards outside search (Wi-Fi password, PIN, names) use the skin's colours. Search keeps the blurred cover colours.
- **Fixed colours.** The fullscreen keyboard's fixed colours became skin tokens.

## Not in this update

- Sound, room and sync wizards: larger text and shorter texts, but their scrolling was not measured screen by screen.
- Bluetooth media controls on the phone remote.

## Validation

See the PR and the release history. Locally:
- unit tests: 621 pass;
- new browser tests: `tests/browser/release-3-26.spec.js`;
- updated browser tests: `skins`, `bluetooth-quality`, `release-3-20`.
