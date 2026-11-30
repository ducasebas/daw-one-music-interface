# GUI 3.18.0 · INSIGHT: scope

Release `2026.11.30-insight.1`, service-worker cache 82, on top of GUI 3.17.8 (CALM, `ec8c394`, published; the owner's Pi still runs 3.17.5). These are the owner's requests of 30 November 2026. Publishing needs the owner's separate approval (see `AGENTS.md`).

| Owner request | Change |
|---|---|
| Notice after an unexpected restart | `server/restart-watch.js` records the boot the app runs in and marks a normal stop (SIGTERM) as clean. A new boot after an unclean end produces one notice. It includes roughly when TuneBox was last running (a heartbeat every minute) and the reason: the bootloader's reset status separates a watchdog reset ("stopped responding… can come from the SD card") from power-on ("the power was interrupted"). It stays in the notification tray until dismissed on this screen, or for three days. It is read-only on the hardware. |
| SD card in Sensors | `storageTelemetry()` reads the card's maker, name, manufacture date and capacity from sysfs, and the root filesystem's use from statfs. A "SD card & storage" card in Sensors warns about an old (5+ years), nearly full (85 %+) or small card, and advises a 32 GB+ A1/A2 card. |
| Current install guide | [fresh-install.md](fresh-install.md) covers saving settings from the old card, Pi OS Lite, hardware lines, TuneBox, restoring settings and the components, plus the recommended clone route with health checks. It has not been tested on hardware. |
| Now Playing in every rest view, optional | Every rest view except "Now playing" (which already shows it) gets a line with the play state, title and artist. The black view shows it dimmed. Display → "Show what is playing in every rest view" turns it off (`prefs.screen.showNowPlaying`, default on). |
| Case-temperature icon looks like an outdoor reading | New device icons: `case-temp` (a box with a thermometer) and `chip` (processor). They are used by the Temperature widget and the Sensors card, which is now labelled "Case temperature". |
| Wide telemetry widget with chosen readings | A new **Telemetry** widget takes two places in the Now Playing strip and shows up to four readings, chosen under Display → "Telemetry widget readings": audio levels (live bars, or "Off" when audio analysis is off), power use, power contract, CPU load, CPU temperature, case temperature and memory. Unknown values show "—". The rest view shows the non-live readings. |

## Update path

Against the published 3.17.5 that the owner runs, the installed planner chooses update-tools (see the release history for the bundle check). Like 3.17.6–3.17.8, the first install on the old card still runs 3.17.5's heavy `npm ci` path. Install after moving to the new SD card.
