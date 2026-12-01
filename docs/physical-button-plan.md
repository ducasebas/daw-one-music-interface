# Plan: physical button and light ring

Status: **plan, 1 December 2026.** Nothing here is built or wired yet. The owner asked for a plan before connecting the button. Wiring, pins and component values below come from the owner's [I/O proposal](hardware/io-layout-proposal.md) and must be confirmed by the owner on the real hardware ([review](hardware/io-layout-review.md)).

## Hardware

**The button.** The owner has a Rugged Metal Pushbutton, 16 mm, 6 V RGB, momentary. Before wiring, the owner checks on the part or its documentation:
- **Common anode or common cathode?** The owner's proposal switches the colour cathodes with a ULN2803 and puts the anode on the auxiliary 5 V, which only works with common anode.
- **Built-in resistors?** Do they exist, and for which voltage? 5 V is below the 6 V rating, so the ring is dimmer but not overdriven.
- **The contact markings:** NO, C and NC for the switch; R, G, B and the common LED terminal.

**The owner's proposed wiring (unconfirmed):**

| Function | Pi pin (physical) | GPIO |
|---|---|---|
| Switch NO | 37 | GPIO26 |
| Switch C | 39 | GND |
| Ring R / G / B via ULN2803 | 32 / 33 / 31 | GPIO12 / GPIO13 / GPIO6 |
| Ring common anode | auxiliary 5 V (TSR 1-2450) | – |

## Constraints that shape the design

- **No wake from a real halt.** A halted Pi 4 wakes only when GPIO3 (pin 5) is pulled low. GPIO3 is I²C SCL, shared by the INA228, HUSB238, TSL2591, PCT2075 and the HAT, and a button there would disturb those transactions while running. So the button does not get GPIO3, and a pin-37 button cannot start a halted Pi.
- **Soft off instead.** The button therefore uses **soft off**:
  - screen off, amplifier in local standby, Pi idle;
  - a short press wakes it within a second;
  - a real power-off stays on the screen, which needs a 1.5 s hold since 3.19.2. Starting again after a real power-off still means reconnecting power.
- **No hard resets.** No use of RUN or GLOBAL_EN for a reset button (AGENTS: no hard resets).
- **Light path.** `deploy/button/button.py`, its unit file and any LED service are host files. Changing or adding them makes the installed updater choose full system maintenance, which has coincided with resets. Phase 1 therefore stays in `server/`, `shared/` and `src/`. Changes on the device side wait for a deliberate system-update plan (phase 3).
- **What exists today.**
  - `button.py`, not installed on the owner's Pi, sends `short` on release and `long` once at 3 s.
  - The server wakes the screen on `short`, or puts it to rest or local standby (setting `buttonAction`), and **powers off** on `long`.
  - The 3 s event arrives while the button is still held, so without a device-side change the server cannot tell a 3 s hold from a 10 s hold.

## Phase 1: button behaviour (software only, light path)

These are server and settings changes for the existing `short` and `long` events.

**Short press:**

| State | Action |
|---|---|
| Screen off or soft off | Wake |
| Screen on | The new setting decides: **Play/pause** (default) or the current choices, screen rest or local standby |

**Long press (3 s):** soft off instead of power-off, which removes the risk of a stray hold switching TuneBox off. The power-off stays on the screen. A long press during an update does nothing, with a notice on the screen.

**Feedback on the screen.** A short toast for each button action, for example "Button: paused" or "Soft off". The screen also shows the soft-off state, so the owner can see what the button did before the ring exists.

**Tests:**
- extend `tests/button-wake.test.js` for play/pause, soft off, waking from soft off, no action during an update, and the token checks that already exist;
- a browser test for the setting and the toast.

**Validation.** Phase 1 can be validated entirely in the simulator. With the button not yet wired, `/api/button` is exercised by the tests.

## Phase 2: connect the button (owner, by hand)

1. **Wire.** With power off: NO to pin 37 and C to pin 39. The internal pull-up is used, so no resistor is needed. The ring stays unconnected.
2. **Install the button service once, by hand.** Run `sudo bash deploy/install-button.sh --gpio 26` from the installed release folder (the path is checked at that time). The script installs `gpiod` in a venv and the `daw-one-button` service. It is a manual install, not an update.
3. **Check:**
   - a short press wakes the screen or toggles play/pause, and a 3 s hold gives soft off;
   - `journalctl -u daw-one-button` shows no errors;
   - nothing happens without a press.

## Phase 3: the light ring (system update, deliberate plan)

**Prototype first.** Before anything is connected to the TuneBox, the owner checks on the bench:
- the common terminal type;
- the current per colour at 5 V;
- the ULN2803 drop and dissipation;
- the state of the ring while the Pi boots.

The GPIOs float until the service starts, so the ring must not flash or glow during boot. Pull-downs on the ULN2803 inputs may be needed.

**PWM.**
- GPIO12 and GPIO13 are hardware PWM through `dtoverlay=pwm-2chan`, a `config.txt` change that needs a reboot.
- GPIO6 needs software PWM.
- Check that the PWM channels are not shared with the HAT's audio.

**Software:**
- a small LED service with explicit states, fed by the server;
- `button.py` gains `down` and `up` events, so the ring fills during a hold and a separate 10 s action becomes possible.

All of this ships as one deliberate system update: written plan, owner approval, and the old-card lesson applied (new card, Apple supply, watchdog in mind).

**Ring states (proposal):**

| State | Ring |
|---|---|
| Rest / soft off | Slow white breathing, dimmed at night by the TSL2591 |
| Playing | Skin accent colour, steady |
| Holding the button | Fills in brightness until the action triggers |
| Update in progress | Amber pulse ("do not unplug") |
| Undervoltage or fault | Red |
| Bluetooth pairing | Blue |
| Off | All channels low (also the boot state) |

## Open questions for the owner

1. The LED terminal type and resistors, from the part or its documentation.
2. What a short press does while the screen is on: play/pause (proposed default), screen rest, or local standby.
3. Whether a real power-off should ever be on the button (10 s, phase 3), or stay on the screen only.
