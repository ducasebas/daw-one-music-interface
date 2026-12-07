# Next session: amplifier output

Deferred at the owner's request on 23 November 2026 because TuneBox is off. Continue the interface work without changing amplifier gain, volume ceilings, DSP headroom or power negotiation.

## 1 December 2026: reset during playback with PCM measurement on

- **Observed by the owner.** On 3.20.0 the TuneBox switched off during playback, and the red LED flashed. The only recent difference the owner names is that the PCM measurement (audio analysis) was on. They suspect it causes the crash.
- **Not yet established.** The cause. The PCM measurement runs a native reader plus an FFT worker, so it adds steady CPU load during playback. That fits both the earlier 5 V margin question and the card question, but nothing has been measured yet.
- **Response.** 3.21.0 suspends the PCM measurement on the device (see [update-3-21-0.md](update-3-21-0.md)), so the test is whether resets during playback stop.
- **Read-only output after the restart (owner, 16:07):**
  - **Reset reason:** TuneBox's restart watch recorded `"reason":"power"` (bootloader `rsts` power-on reset), not `watchdog`. So the Pi lost or browned out its supply; it was not a software hang, which the 3-minute hardware watchdog would have reset.
  - **Previous boot (09:41–15:52), last logged second 15:52:08:**
    - no kernel panic, oom, segfault, mmc or v3d error;
    - no "Undervoltage detected" line in the saved journal;
    - the log simply stops during normal activity: the health probe OK at 15:51:54, avahi at 15:52:08.
    - At 15:51:26–27 a stream stopped and restarted. The amplifier reported its usual "Clock fault" at clock start, cleared it and unmuted at −9 dB.
    - The manager answered `measurement-status` at 15:50:05 and 15:50:21.
  - **Settings and state now:** `audio-analysis.json` says `enabled:true`. `get_throttled` shows `0x0` for the 11 minutes since the restart, at 52 °C. There is no `pmic_read_adc` output, which fits a Pi 4 (BCM2711 addresses in the log).
  - **The LED:** the owner saw the red LED flashing. On a Pi 4 that LED blinks when the 5 V input drops below its threshold.
- **Reading.** A power-on reset with a flashing red LED points to the 5 V supply dipping, not to the PCM software crashing. The PCM reader and FFT worker cannot cause a power-on reset themselves. They add some CPU load, and so some current, during playback, which can tip a marginal supply.
- **Owner's answers (1 December 2026):**
  - The supply was the GaN charger, with the same cable as before.
  - With that charger it had run all night and day without the PCM measurement, and without problems.
  - At the reset, the volume was low with hardly any bass.

  So the amplifier load was small. The added load was the measurement's CPU work, on the charger that was also in use during the resets of 29 November. The Apple 90 W supply ran for hours then.
- **Not established.**
  - Why the supply dipped: the charger in use, the PD contract, the cable, or an amplifier peak.
  - Whether the measurement was the deciding load: the runtime's PCM events go to TuneBox's own runtime log, not the journal.
  - The missing undervoltage journal line is not conclusive, because the last seconds before a power loss may not reach the card.

## 1 December 2026, 16:41: 3.21.0 install attempt reset by the watchdog

The supply was the GaN charger, with music paused.
- **The run.** The 3.20.0 updater downloaded 3.21.0 in two seconds (16:41:29–31), reported `verifying`, and nothing more was logged. The Pi restarted at about 16:41:40.
- **Reset reason.** TuneBox's restart watch recorded `"reason":"watchdog"`. That is a hang reset by the hardware watchdog, unlike the power-on reset at 15:52.
- **State after the reset.**
  - Still on 3.20.0 (`installed.json` `e6bb20f`).
  - The next check reported 3.21.0 `available`.
  - `get_throttled` was `0x0`, 8 minutes after the boot.
- **Reading.** The same pattern as 30 November: a hang during the large card writes right after the download. Whether the card or a supply dip behind it is the cause is not established. Both resets that day were on the GaN charger.
- **Advice given.** Shut down cleanly, switch to the Apple 90 W supply, start the 1 s `get_throttled` logger, and install again. If it hangs again on the Apple supply without undervoltage, the card is the next step.

## 1 December 2026, 16:53: second 3.21.0 attempt, again reset by the watchdog

The owner did not say which charger was in use.
- **The run.** The download finished in two seconds (16:53:20–22), then `verifying`. The journal stops at 16:54:01.
- **Reset reason.** The restart watch recorded `"reason":"watchdog"`; its last heartbeat was at 16:53:47.
- **The 1 s `get_throttled` logger.** It logged `0x0` at 16:53:12, at 16:53:42 and at 16:54:20, a minute into `verifying`. The sticky bits show no undervoltage since boot up to that moment. The logger syncs each line, which explains why its last line is later than the journal's.
- **Pattern.** Three hangs at the same step: right after the download, during extraction and verification (heavy card writes). One was on 30 November, two on 1 December. None had a kernel error or undervoltage record.
- **Reading.** This points to the 8 GB 2018 card hanging under sustained writes, rather than a supply dip. A dip in the last second cannot be excluded.
- **Advice.**
  - Stop installing on this card and stay on 3.20.0.
  - Switch the PCM measurement off by hand, because 3.21.0 is not installed and `audio-analysis.json` is still `true`.
  - Move to the new card, and run a read-only `dumpe2fs -h` check for filesystem errors.

## 1 December 2026, evening: new card, 3.21.0 installed

- **Clone.** The owner cloned the old card with `dd` and the Raspberry Pi Imager to a new 128 GB card. After `do_expand_rootfs` the root has 117 GB, with 6.4 GB used. `forcefsck` ran at boot. `dpkg --verify` lists only intentionally edited configuration files, plus `g_ether.conf`.
- **Install.** On the new card the 3.21.0 install passed `verifying` in 5 s and completed in about 20 s (18:01:00–18:01:20, `"runtime":"reused"`). The same step had hung twice on the old card that afternoon. The 1 s `get_throttled` logger was running.
- **Charger.** The Apple 90 W supply was used for this install (owner, 1 December 2026).
- **Reading.** The install hangs belong to the old card. The power-on reset during playback at 15:52, on the GaN charger with the PCM measurement on, is a separate question. The measurement is suspended in 3.21.0, and the Apple 90 W supply remains the recommended one.
- **Next.** Re-enabling the measurement is a deliberate test for the owner to decide on. The suggested way:
  - only after a few days stable on the Apple supply and the new card;
  - short, at low volume, with the `get_throttled` logger running and the INA228 logger if available;
  - with the owner present, so it can be reverted at once.

## 1 December 2026, ~18:25: PCM test on the Apple supply ends in power-on resets

The owner chose to test the measurement again (`DAW_PCM_ANALYSIS=on`) on the Apple 90 W supply and the new card, with the 1 s `get_throttled` logger running.
- **The test boot.** The logger showed `0x0` up to its last line, 18:24:50, at 58–66 °C. Then the Pi switched off, with the red LED. The flag never changed in time to be logged before the reset, so the drop was abrupt.
- **The next boot (−1, 27 s).**
  - "Undervoltage detected" 3 s after boot, "Voltage normalised" 2 s later.
  - The owner removed `DAW_PCM_ANALYSIS=on` and restarted TuneBox.
  - Seconds later the Pi reset again: restart watch `"reason":"power"`.
  - The timestamps of these boots overlap, because the Pi has no clock until NTP syncs.
- **The current boot.** `get_throttled` is `0x50000`: undervoltage and throttling have occurred since boot, with the measurement already locked again.
- **Reading.** On both chargers, the Pi's 5 V input collapses under load bursts: the measurement, a boot, a service restart. That is no longer a charger-only or measurement-only question. The measurement adds enough steady load to trigger it within half an hour; without it, the box had run a night and a day on the GaN charger.
- **Next, read-only.** Run the 275 Hz INA228 peak logger (`tb-power-peaks`) next to the `get_throttled` logger. It tells two cases apart:
  - **The 20 V input sags:** the source or the PD side is at fault.
  - **The input holds while the Pi reports undervoltage:** the HAT's 5 V regulator or the 5 V path into the Pi is at fault.
- **Not allowed.** No PD experiments, no forced currents and no attempts to provoke a reset.
- **18:32, not a crash.** A later "crash" was a normal shutdown: the journal shows `systemd-poweroff` at 18:32:27, the red LED was steady rather than fast-blinking, and the restart watch recorded no new notice.

## 2 December 2026, ~11:07: power resets at "Install now" and right after the next boot

- **Observed by the owner.** The owner tapped Install now for 3.23.0 on the screen, with music playing, and the TuneBox switched off at once ("instant crash"). The update journal of the next boot has no entries; the run did not get far enough to log.
- **The next boot (−1).** It lasted 23 s (11:07:00–11:07:23):
  - "Undervoltage detected" 3 s after boot, "Voltage normalised" 3 s later;
  - then another reset with restart watch `"reason":"power"`.
- **The current boot.** `get_throttled` is `0x0` at 1 minute uptime. The Pi is still on 3.22.0.
- **Reading.** The 5 V input dips at load bursts: a boot, and the start of an install (pause, download, verify). This repeats 1 December. The owner had reported the supply as stable, which holds for steady playback but not for bursts. It is not caused by the music.
- **Requested, read-only:**
  - the charger in use;
  - one minute of `tb-power-peaks` at idle (Vmin of the 20 V input);
  - a visual check, power off, that the HAT is seated straight on the header.
- **Advice.** No new install attempt until the cause is clearer, to protect the new card.

## 2 December 2026: Bluetooth installer blocked by the idle clock fault

- **What happened.** `deploy/install-bluetooth.sh` refused with "Resolve amplifier faults first". It checks `faults.some(f=>f.active)` and so counts the latched `Fault Clock`, which the rest of TuneBox ignores through `blockingFaults` and `idleFaults` in `deploy/manager/dsp.mjs`.
- **The owner's read-out.** Only `Fault Clock` was on, also while music played. All overcurrent, DC, temperature and PVDD faults and warnings were off.
- **Not fixed in the light path.** Changing the installer is a host-file change, so the installed planner would choose full system maintenance; `tests/runtime-integrity.test.js` confirms this. The fix (use `blockingFaults`) belongs in the next deliberate system update.
- **Workaround given.** Run the installer from a temporary symlink copy of `/opt/daw-one` in which only that check ignores `Fault Clock`, then remove the copy. The installer only uses its own folder to copy files into `/usr/local/lib/daw-one-control`, so no unit points at the temporary path.
- **The `update-appliance.sh --apply` run.** The same day it completed without a reset: "Complete device update applied".

## 2 December 2026, afternoon: Bluetooth debugged, boot resets, warm buck capacitor

**Bluetooth: four causes, each fixed by hand on the Pi.** The owner applied each fix by hand. 3.26 carries them in the code; see [update-3-26-0.md](update-3-26-0.md).
1. **Radio soft-blocked.** `rfkill` showed `Soft blocked: yes`, and bluetoothd logged "Failed to set mode: Failed (0x03)". Fixed with `rfkill unblock bluetooth`.
2. **Audio stream refused by the agent.** BlueZ authorizes A2DP under `0000110d`, which was missing from `AUDIO_SERVICES`; the log showed "Access denied: Confirm pairing on TuneBox" although the iPad was approved. Fixed in the installed `agent.py`, with a backup in `agent.py.bak`.
3. **Player refused by D-Bus.** `bluealsa-aplay` running as `dawbluetooth` got "Rejected send message … destination=org.bluealsa.TuneBox". Fixed with `/etc/dbus-1/system.d/tunebox-bluealsa.conf`.
4. **Phone volume overrode TuneBox.** iOS uses absolute volume, so the iPad slider scaled the stream. Fixed with `--volume=none` in the installed `audio.mjs`, with a backup in `audio.mjs.bak`. TuneBox could raise the level but could not move the iPad slider.

**After switching back to Music Assistant the volume control disappeared, also after a reboot.**
- **TuneBox side.** The restore was fine: no journal, player running, gains 0 dB.
- **Music Assistant side.** `players/get` reported no `volume_level` and no `volume_set` for the local player, while `players/all` reported volume 20 and `volume_set`.
- **Fix.** 3.26 falls back to the player list.

**Boot resets with the red LED flashing fast, and one reset during normal Music Assistant playback.**
- **The supply.** All on the Apple supply.
- **The capacitor.** The owner found a capacitor on the 5 V buck that gets hot: 470 µF 35 V, marked "CS", no temperature rating printed, likely 85 °C. It felt "niet heel heet" (not very hot) after the playback reset. The temperature sensor (PCT2075 at 0x37) was then taped on it and read about 30 °C at idle.
- **Hypothesis, not confirmed.** It sits on the buck input, and its ripple-current rating is too low for about 1.3 A RMS, so it filters worse at load bursts. Candidate replacement:
  - a low-ESR 470 µF, at least 35 V, 105 °C part with at least 1.5 A ripple current;
  - optionally 2–3 × 10 µF 50 V X7R next to it.
  
  The owner decides on any hardware change.
- **Owner's mitigations.**
  - `arm_freq=1000` under `[all]` in `/boot/firmware/config.txt`.
  - GPU on by hand: `--disable-gpu` removed from `/opt/daw-one/kiosk.sh`.
  - After that boot: `throttled=0x0`.
- **Why the GPU was off.** The GPU flag was found off although `KIOSK_GPU=true`. The exact cause on the Pi was not found. One code path does reset it: system maintenance reinstalls `kiosk.sh` after the GPU step. 3.26 removes the flag from the host script and reapplies the choice after maintenance.
- **I²C bus at boot.** 0x08 HUSB238, 0x29 TSL2591, 0x37 PCT2075, 0x40 INA228, 0x4a in use by the HAT driver.

## Retained observations

- Two self-built wall speakers, each with one driver.
- The owner reports about 15 W total system consumption at 90% TuneBox volume. Earlier observations were around 10 W. Which meter/display supplied the number is not yet confirmed.
- Driver model, nominal impedance and RMS rating remain unknown. A single driver does not establish low impedance.
- On 25 November 2026 the owner supplied ALSA readbacks: Channel Left Gain = -9 and Channel Right Gain = -9, both with range -110 to 0. This confirms equal channel attenuation; the origin of that attenuation remains unverified. The owner later read all 15 EQ bands: 20/32/50/80/125/200 Hz at 0; 315/500/800 Hz at -2; 1250/2000/3150 Hz at -3; 5000/8000/16000 Hz at -2. No band has positive boost. There is no confirmed amplifier fault or confirmed power ceiling from these observations alone.

## Power and storage findings, 29 November 2026 (owner's read-only output)

- **Resets during playback.** Hard power loss happened with the Verbatim GaN charger at a 20 V / 3 A contract, at 10:57, 11:14 and twice around 11:30. Each time the Pi's red LED flashed fast and the Pi did not recover until the owner unplugged it. The journal stayed healthy up to the last second; `throttled=0x0`. A once-per-second logger showed a steady 20.10–20.14 V at 5–9 W until the end, but INA228 telemetry refreshes only every 2 s, so a short transient would not appear. No resets occurred without music. The GaN charger offered 60 W or 100 W at different times without any change by the owner. After switching to an Apple 90 W charger (90 W contract), TuneBox ran for over 3 hours without a reset. The leading hypothesis is that the GaN source cut out on transient amplifier peaks above its contract, or renegotiated, and fell back to about 5 V. This is unproven: no multimeter reading was taken during a fault.
- **Resets during installs.** These happened within about a minute after `npm ci`, during chown/chmod, `verifyTree` and `sync`, and the Pi recovered by itself. Bootloader `rsts` was `0x00001020`, which suggests a watchdog-path reset after a kernel hang or panic (`kernel.panic=5`, systemd hardware watchdog 3 min). The card is an 8 GB Kingston/Toshiba `SA08G` from 08/2018, no A1/A2, 85 % full. The owner is replacing it with an A2 card (SanDisk Extreme PRO). This cause is unproven.
- **Update, 29 November 18:29.** The Apple 90 W supply was connected, no music was playing, and the 3.17.6 install had just finished `npm ci`. The owner then found the red LED flashing fast; the Pi needed a power re-plug. The heavy update phase therefore also coincides with a 5 V dip, and two failure modes now look like one: combined load on the Pi's 5 V rail. Suspects are the HAT's 5 V regulator, how the display is powered, and SD-card current. This is unproven. `rsts` afterwards read `0x00001020`. 3.17.7 removes most of that update load.
- **Decisive measurement, 30 November 08:32 (3.17.8 install attempt).** A read-only INA228 peak logger sampled about 205–280 times per second. The CPU was capped at 1.0 GHz by hand, with the Apple supply at 20.48 V and no music playing. During `npm ci` (08:32:27–08:32:38) the input stayed at 7.0 W average and 7.9 W maximum, roughly 1.3 A at 5 V, with no spikes. The last logged second was 08:32:39, and the Pi then stopped. The owner re-plugged it; it booted at about 08:34, and 3.17.5 remained active. Load-induced 5 V overload is therefore unlikely to cause the install failures. The leading explanation is now a hang of the 8 GB 2018 SD card during the post-`npm ci` flush: the watchdog-path reset (`rsts` 0x20) is followed by a card that stays unresponsive until a power cycle. This is not proven. Next step: replace the card and retry the install.
- **Owner's correction, 30 November.** The fast red LED was never seen during updates, only during normal running or playback. These are therefore two problems:
  - **A:** power loss during normal use, with the red LED and a re-plug needed (power path; cause open);
  - **B:** update resets after `npm ci`, without the red LED (an SD-card hang is suspected).
  The peak logger (`/usr/local/bin/tb-power-peaks`, writing `~/power-peaks.log`) stays running during normal use to capture the last seconds before an A event. It must be restarted after each boot.
- **30 November 09:01, I/O-throttled attempt.** The owner set, until reboot:
  - `IOWriteBandwidthMax` 4 MB/s and `IOWriteIOPSMax` 200 on `daw-one-update.service`;
  - `vm.dirty_bytes` 4 MB;
  - a 1.0 GHz CPU cap.

  The update reached `verifying` at 09:01:26. The peak logger's once-per-second fsync then took longer and longer to come through, with gaps of 13, 9, 10 and 21 s between 09:01:38 and 09:02:31. The Pi then reset during extraction, before `npm ci`, and booted again at about 09:03:40 by itself, without a re-plug (owner). Input power stayed flat at 7–8 W and 20.47 V throughout. This strongly supports an SD-card stall or hang under sustained writes as the update fault (B); throttling does not help. No further installs on this card.
- Do not provoke either fault. Keep the PD rules unchanged: no live PD experiments; requests above 3 A only with a confirmed 5 A cable.

## Resume here when TuneBox is on

The two channel gains were read as -9 on 25 November. These commands can repeat the readback without changing a setting:

```bash
amixer -c LouderRaspberry cget name='Channel Left Gain'
amixer -c LouderRaspberry cget name='Channel Right Gain'
```

The reported current curve needs no positive-boost headroom. Review saved local attenuation and the existing gain controls at low playback volume before a deliberate gain restoration; the owner has not reported changing either gain. The current Warm preset uses cuts; an earlier positive EQ can have left reserved channel headroom. Identify the drivers and their impedance, confirm the meter and whether the observation is an average or peak, and inspect the complete volume chain: Music Assistant/Squeezelite, mute/volume ceiling, local-control attenuation, digital amplifier volume and current fault flags. Inspect the actual supply contract/voltage and temperature separately. Compare readings during ordinary listening; do not provoke the unresolved power interruption or increase gain simply to reach a wattage target.

The present DSP reserves digital headroom for positive EQ. Local fallback volume can also retain channel attenuation. These are paths to inspect, not established causes. Average power drawn from the supply is not the peak output power into the speakers, and a volume percentage is not a calibrated wattage.

## 30 November 2026, afternoon: 3.18.0 installed on the old card

Owner's observations and logs, in order:
- 15:45: the first attempt stopped abruptly 0.3 s after the 20 MB download reached 100 %. The INA228 log stayed steady at 20.43 V or more, with a last value of 9.7 W average and 11.0 W peak. The red LED flashed and the owner had to power the Pi on manually. The next boot logged `Undervoltage detected!` 21 s after start, normalised 2 s later (`throttled=0x50000`). No undervoltage appears in the kernel logs of the five boots before it.
- 16:01: the next attempt reused `node_modules`, then stopped abruptly about 8 s later, during the file check and `sync` before activation. The Pi restarted by itself and `throttled=0x0`.
- The failed attempts left eight release slots, which blocks installs ("Release storage full"). The owner removed six, keeping the active slot and the previous one.
- 16:09–16:11: the install succeeded. It ran with `vm.dirty_background_bytes=1048576 vm.dirty_bytes=4194304` (small, continuous writeback until the next reboot), a 1.0 GHz CPU cap, minimum screen brightness and no music. Runtime reuse took 9 s, and the update-tools refresh and health check passed.

Reading: the abrupt stops coincide with large bursts of card writes, and small writeback avoided them. That supports a card that hangs on large writes. The 5 V supply is the Louder HAT's on-board regulator through the GPIO header. One undervoltage event at boot remains unexplained, and no multimeter measurement of 5 V at the Pi exists yet.


## 3 December 2026 — native Squeezelite synchronization

A changing audible offset was reported between the local Louder output and a remote digital endpoint in the same native group. Read-only data showed the same group/track, no recorded throttling, and the Louder hardware at 48 kHz with 480/1,920-frame period/buffer (10/40 ms). No matching error lines appeared at the player's current verbosity; actual resync events were not captured.

Systemd's original options are `-r 44100-96000`, default ALSA/output buffers and `plughw:CARD=LouderRaspberry,DEV=0`. Read them with the existing `running_arguments` helper; Squeezelite modifies separators in `/proc` and can make the range look truncated. The pinned driver declares 48 kHz only. The actual incoming stream rate was not measured, so do not equate the advertised range with a measured resampling event.

The owner enabled queue flow and fixed 48 kHz on the local native leader in Music Assistant, then started a fresh group session and reported perfect sync. The previous values were queue flow off / Smart. That is a successful listening trial, not proof distinguishing format policy from a fresh stream start. Retain the working setting for this setup and observe several transitions and a cold join. No static timing trim, amplifier gain, Rivo volume, Pi unit/driver, GPIO or power configuration was changed from this workspace. The TOUCH GUI candidate does not write these external MA settings automatically.
