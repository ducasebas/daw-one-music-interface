# GUI 3.28.2 RECOVERY

Local candidate `2026.12.06-recovery.1`, service-worker cache 105. The owner approved publication on 6 December 2026; configured review/main CI must pass before signed publication. The accepted installed baseline is 3.28.1 SOURCES, main `bce4d3597696097d18d1bf6a9441b92edea67223`.

## Power recovery

A failed optional automatic PD setup kept Squeezelite stopped, making the local player absent from Music Assistant. The power wizard then required that missing player to connect before it could repair power setup. The accepted immediate recovery disabled the three optional automatic PD startup flags through the existing manager and restarted only the player/backend. Music Assistant and the player returned. No voltage or contract request was sent. Keep those startup flags off; this update does not restore them.

Power preparation and the root manager now allow recovery without Music Assistant only when local ALSA playback is verified silent. The root check still refuses active or unprovable audio, Bluetooth/Spotify, source-software installation, room/sync measurements, device faults and an enabled amplifier. It reads every playback subdevice, including all eight Pi headphone endpoints. Connected players still follow the existing group/idle rules. Offline recovery sends no commands to cached MA groups or other rooms.

Discovery still only queries source capabilities. Changing power still requires a separate on-device confirmation of the exact newly offered 20 V profile. Cable confirmation above 3 A, request IDs/expiry, result matching, the durable interruption journal, qualification readback and startup opt-in remain. No PD worker, ISET, wiring, driver or hardware limit changes. A previously measured 15 V rail is not described as an already established 20 V contract. Why that rail changed remains unproven.

## DSP level

The ordinary Bass control added positive gain to six EQ bands. The conservative driver guard sums positive bands before reserving channel headroom: +4 dB Bass could require −24 dB channel gain, rather than the established −9 dB. The actual device subsequently reported −33 dB on both channels and Digital Volume raw 64. Returning the tone slider did not restore the attenuation. Flat/default helpers could also unexpectedly request 0 dB channel gain.

The simple layer now derives relative tone balance with cuts only. It subtracts any positive peak from the shaped bands, retaining the requested bass/treble relationship within hardware limits. It preserves channel gains and the independent master volume. Flat, Soft, Warm and Restore defaults also preserve established channel gains. Advanced positive EQ retains the original root headroom guard and verified/rollback write path. This is not a measured loudness-matching algorithm: music with different spectra can still sound somewhat quieter.

There is no gain-raising migration in this candidate. After the owner explicitly requested immediate DSP recovery, the existing manager muted the master at 5%, saved a private DSP/master backup, removed positive bands, and verified both channels at the previously established −9 dB. The owner confirmed normal sound after unmuting. Keep that established level; do not restore loudness automatically during an update.

## Update progress

A stored failed maintenance record was attached to a genuinely new installation's progress, so a stale failure could appear while the new attempt was still running. Once a new accepted install actually starts downloading, its active phases no longer carry that historical failure as their progress label. An ordinary update check still retains actionable failure status. Current maintenance steps and genuine new failures remain visible. Private failure evidence and interrupted-maintenance safeguards are not cleared.

## Continuous install dimming

The preparation had already dimmed the display, but its normal status poll restored brightness during the updater's initial Checking phase. A bounded handoff record now keeps the screen dim while a stale Available/Checking status gives way to Downloading. It survives an app restart on the same boot, expires after two monotonic minutes if no install starts, and releases on a real failure/defer/completion.

The display service's stop hook also wrote 80% before being restarted by maintenance. Its stop/restore path now reads the actual display preference and the valid durable install-dim record. Both the running loop and stop hook cap the backlight at 5% during installation. A damaged record is ignored; shutdown can still turn it fully off. No service template or kernel change is needed. A preparation notice, update expectations and independent progress page explain brief dimming, flicker or darkness during display-service restarts. The old installed frontend necessarily delivers the beginning of the first upgrade; subsequent installs use the repaired handoff.

## User attenuation

Settings → Playback adds Muted volume, default 2%, adjustable from 0 to 10%. Zero selects silence. User mute fades the local Digital Volume down over about 450 ms with at most sixteen verified ALSA writes. It never writes above unity raw 103 and never raises a volume already below the chosen level. The slider follows the fade. A fresh volume gesture cancels user attenuation and continues from the low current level; a toggle restores the remembered level subject to the current ceiling. The old remembered level is never applied as part of a drag.

This applies to the independent local master for MA, Bluetooth, Spotify and the phone remote. No group or Rivo volume command is sent. A new valid gesture cancels a fade; stale manager sessions cannot interrupt it or replace newer state. User attenuation persists through a manager restart while respecting any reduced ceiling. Older helpers fall back to their original zero mute rather than receiving unsupported arguments. The simulator follows the same user attenuation contract.

Safety/system mute remains a separate immediate-zero operation: existing root calls without a user mute level retain their meaning. Such a mute cancels a pending user fade, retains priority over older queued increases, and is verified at raw zero. Power/DSP recovery scripts and source handovers retain that behavior. A user attenuation flag does not certify local silence for power or installation; the physical ALSA/activity guards remain.

## Installation plan

This deliberately requires system maintenance from installed 3.28.1. The source planner identifies exactly ten changed host dependencies:

- `deploy/display/control.py`
- `deploy/manager/output-volume.mjs`
- `deploy/manager/power-telemetry.mjs`
- `deploy/manager/progress.html`
- `deploy/ota/maintenance.mjs`
- `deploy/ota/policy.mjs`
- `deploy/ota/update.mjs`
- `shared/device-manager.js`
- `shared/dsp-settings.js`
- `shared/volume.js`

The complete system installer and updater service/timer templates are unchanged. Keep actual dim confirmation, the 900 MHz CPU cap, three-second pauses, low-priority extraction, runtime reuse, checksums and health verification. No extra software is installed as part of this hotfix. The immutable TOUCH-to-3.28.1 repair is tested against its original frozen modules; its public hashes are unchanged. A Pi already running 3.28.1 needs no new bootstrap.

## Physical acceptance after an authorized install

Start quietly and confirm play/pause/skip, two tracks and local volume independent of Rivo. At a low master setting, change Bass/Treble/Loudness and return them: both channel gains must stay at the same saved level. Test opening and cancelling power discovery without MA, separately from any confirmed contract request. Keep automatic PD startup off during recovery. Confirm that a user mute fades to the configured low level, a drag unmutes without restoring the old louder value, and Rivo remains unchanged. Observe the Checking-to-Downloading handoff and display-service restart without a bright flash. Confirm live update progress, the installed build/commit, the display service and ordinary reboot recovery. Browser/ALSA fixtures do not establish physical audio, thermal, power or latency acceptance.
