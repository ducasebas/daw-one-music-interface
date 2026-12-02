# GUI 3.24.0 · RADIO

Release `2026.12.02-radio.6`, service-worker cache 94. Builds on the published [3.23.0](update-3-23-0.md), which was not installed.

## Observed (2 December 2026, ~11:07)

The owner tapped Install now on the screen, on the Apple 90 W supply with music playing, and the Pi lost power at once. The next boot reported undervoltage 3 s in and reset again after 23 s (restart watch `"reason":"power"`); see the [hardware notes](hardware-next-session.md).

The owner decided: "instead of continuing on this, the software must do it in steps".

## Change: installs in steps

- **The updater** (`deploy/ota/update.mjs`, an updater-only file, so the light path):
  - the CPU cap during an install is now 900 MHz, from 1 GHz;
  - a 3 s pause comes after the cap is set, after the download, after the extraction and before activation, so the supply can settle between heavy steps;
  - the archive is extracted with `nice -n 19` and `ionice -c 3`;
  - the order and checks are unchanged; the existing 5 s pause before activation remains.
- **A manual install from the screen** (`server/manual-update.js`): after music is paused and the pause is confirmed, it waits 3 s before it asks the manager to install.

**When this takes effect.** The installed updater performs each install. These steps therefore apply to installs after 3.24.0 is installed. Installing 3.24.0 itself still runs the 3.22.0 updater: for that one install, the owner caps the CPU by hand first (see below).

## The one install of 3.24.0 by hand

1. Pause the music.
2. Cap the CPU at 900 MHz: write `900000` to `scaling_max_freq` of each cpufreq policy.
3. Put the screen at rest.
4. Start the install over SSH.
5. Afterwards, restore the maximum from `cpuinfo_max_freq`.

The installed updater keeps an existing lower cap, because its own cap only lowers a value. It restores only what it changed.

## Validation

- **`tests/runtime-integrity.test.js`:**
  - the 900 MHz cap comes before the download;
  - there are pauses after the cap, the download and the extraction, and before activation;
  - extraction runs at the lowest priority;
  - the screen path waits after the pause;
  - the candidate still reaches the installed 3.22.0 through the light `update-tools` refresh.
- **Unit tests:** 606 pass.
- **Not verified on the device:** whether the steps prevent the dips. The cause of the dips is not established.
