# GUI 3.22.0 · RADIO

Release `2026.12.01-radio.4`, service-worker cache 92. Builds on [3.21.1](hotfix-3-21-1.md) and includes the unpublished [3.21.2](hotfix-3-21-2.md): the amplifier is never left silent by accident. Requested by the owner on 1 December 2026.

## Changes

- **The number on Queue.** The Queue button shows how many songs follow the current one. The count comes from Music Assistant's queue total (`items` minus `current_index`, new `upcoming` in the snapshot), or from the visible window. The badge is hidden at zero and during Bluetooth.
- **Track radio while loading.**
  - The pill opens at once with "Finding songs", a light sweeps across it, and the waves run faster.
  - After the start, while nothing waits after the current song yet, the label above the title reads "Finding similar songs…" and glows gently.
  - Both settle once Music Assistant has added songs.
- **Brightness.**
  - With automatic brightness, the slider shows the actual backlight level, refreshed every 3 s from the display service while Display is open.
  - Moving the slider switches automatic brightness off and keeps the chosen level.
- **The power dialog.**
  - **Screen off:** screen rest, and the music keeps playing.
  - **Restart:** a 1.5 s hold, like power off. It uses the manager's existing `reboot`, which runs only while this TuneBox is silent; otherwise the dialog says to pause first.
- **The amplifier level for a new device.** The guard from 3.21.2 restores a remembered level. Without one, it now uses TuneBox's standard 0 dB rather than −20 dB; the owner asked not to make it lower than needed. The manager's headroom rule still applies.

There are no `deploy/` changes, so the update takes the light path.

## Asked, not changed here

- **The −9 dB channel gains.** TuneBox's standard is 0 dB. The −9 dB is attenuation from an earlier EQ boost that the current curve (cuts only) no longer needs. It is left as is, because raising digital gain raises peak current, and the power faults of 1 December are unresolved. The owner decides when to return to 0 dB (Sound → Reset).
- **Activating the PIN.** It works with the touch keyboard in the simulator. The device-side cause needs the owner's output.
- **The Bluetooth receiver.** It is supported only when `/etc/daw-one/bluetooth.json` says `verified: true`, which `deploy/install-bluetooth.sh` writes. The device-side check is pending.
- **The PCM stream.** A one-shot, read-only reader check was given to the owner; the continuous measurement stays suspended.

## Validation

- Unit tests: 603 pass, including `tests/amp-level.test.js`.
- `tests/browser/release-3-20.spec.js`:
  - the queue badge;
  - the radio loading state through to "Track radio";
  - the power dialog: restart needs a hold, screen off goes to rest.
- `wall.spec.js` and `flow.spec.js` pass, 30 browser tests in this run.
