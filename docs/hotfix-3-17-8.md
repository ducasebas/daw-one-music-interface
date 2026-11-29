# GUI 3.17.8 · CALM: scope

Release `2026.11.29-calm.1`, service-worker cache 81, on top of GUI 3.17.7 (LIGHT, `593c32f`, published but not installed). The owner chose the software measure "4" on 29 November 2026 ("Ja voer 4 door"). Publishing needs the owner's separate approval (see `AGENTS.md`).

## Why

According to the manufacturer, the Louder HAT's 5 V regulator is rated up to 3 A, enough for a Pi 4 "if your peripheral is not too power hungry". The Waveshare 7-inch DSI display draws about 0.6 A on the same rail; there are no USB devices. A Pi 4 under heavy load adds roughly 1.2–1.6 A, with brief spikes higher. That leaves little headroom for transients at the moments the Pi failed: the heavy install step and the first Chromium start with the GPU. The 3.17.7 install on 29 November also stopped and rolled back to 3.17.5. The cause is still unproven; 5 V has not been measured during a fault.

## Change

| Measure | Change |
|---|---|
| CPU cap during installs | `calmCpu()` in `deploy/ota/verify-tree.mjs` lowers `scaling_max_freq` of every cpufreq policy to 1.0 GHz from the preparing phase until after the kiosk restart. It restores the saved values before `installed` and also on any exit (`process.on('exit')`). It only lowers, never raises, and does nothing without cpufreq. |
| Included | 3.17.7: reused `node_modules`. 3.17.6: GPU on, clean look, skin previews, six tiles, search filters, notices. |

Changed host files: `deploy/ota/update.mjs` and `deploy/ota/verify-tree.mjs` (update-tools).

## Installing it the first time

The updater that installs 3.17.8 is still the installed 3.17.5 code, which has no cap and runs `npm ci`. For that one install, the owner caps the CPU by hand. The cap lasts until the next reboot.

```
echo 1000000 | sudo tee /sys/devices/system/cpu/cpufreq/policy0/scaling_max_freq
```

Also set the display to about 30 % brightness and play no music. Later updates apply the cap themselves.
