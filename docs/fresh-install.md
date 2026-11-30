# Fresh installation on a new SD card (owner's TuneBox)

Status: **written 30 November 2026 from the repository's install scripts; not yet tested on the owner's hardware.** If a step does not match what you see, stop and report it. The recommended route remains cloning the old card (see "Clone instead"). Use this guide when a clean system is wanted, or when the old card's system turns out damaged.

The old card stays untouched as a fallback. Put it back in if anything goes wrong.

## 0. Before you start: save your settings from the old card

Run this on the old, still working TuneBox over SSH. It only reads, and writes one archive to your home folder.

```
sudo tar czf ~/tunebox-settings.tgz --ignore-failed-read \
  /etc/daw-one.env /etc/daw-one-display.env /etc/daw-one /etc/daw-one-power /etc/daw-one-updater \
  /var/lib/daw-one-state /boot/firmware/config.txt /boot/firmware/cmdline.txt \
  /etc/systemd/system/*squeezelite* /etc/default/squeezelite* /usr/local/bin/tb-power-peaks
sudo chown "$USER" ~/tunebox-settings.tgz
```

Copy it to your Mac, from a Terminal on the Mac:

```
scp dawdev@dawdev.local:tunebox-settings.tgz ~/
```

The archive holds these items:
- your preferences and state (`/var/lib/daw-one-state`);
- the Music Assistant connection and token (`/etc/daw-one`);
- the power-monitoring confirmations (`/etc/daw-one-power`);
- the updater channel and key (`/etc/daw-one-updater`);
- your Squeezelite drop-ins, including `zzz-stability.conf`;
- the display and HAT lines in `config.txt`.

**Keep it private.** It contains a token.

## 1. Write Raspberry Pi OS Lite (64-bit)

Use the Raspberry Pi Imager on the Mac to write **Raspberry Pi OS Lite (64-bit)** to the new card. In its OS customisation:
- use the **same user name** (`dawdev`) and **host name** (`dawdev`) as before;
- enter your **home Wi-Fi**;
- enable **SSH**.

Boot the Pi with the new card and log in over SSH.

## 2. Display and Louder HAT (hardware lines)

The display and the Louder HAT need lines in `/boot/firmware/config.txt`. The repository does not install them, and they depend on your exact hardware, so copy them from your old file instead of guessing:

```
mkdir -p ~/old && tar xzf ~/tunebox-settings.tgz -C ~/old
grep -E '^(dtoverlay|dtparam|display_|gpu_mem)' ~/old/boot/firmware/config.txt
```

Add the lines it lists that are missing (`sudo nano /boot/firmware/config.txt`), for example the `vc4-kms-dsi-waveshare-panel` and Louder (`tas58xx`) overlays. Then reboot. Install the Louder HAT driver itself as the manufacturer describes, as you did on the old card.

## 3. Node.js and TuneBox

```
sudo apt update && sudo apt install -y git curl
```

Install Node.js 22 or newer system-wide, as in [node-runtime.md](node-runtime.md), and check that `sudo /usr/bin/env node --version` shows v22 or higher. Then:

```
git clone https://github.com/ducasebas/daw-one-music-interface.git
cd daw-one-music-interface
sudo bash deploy/install.sh --target pi4 --updates notify
```

## 4. Restore your settings

Stop TuneBox, put the saved files back and start it again:

```
sudo systemctl stop daw-one.service
sudo tar xzf ~/tunebox-settings.tgz -C / etc/daw-one.env etc/daw-one etc/daw-one-power etc/daw-one-updater var/lib/daw-one-state 2>/dev/null
sudo chown -R dawone:dawone /var/lib/daw-one-state
sudo systemctl start daw-one.service
```

Squeezelite: install it as before, then restore your drop-ins from `~/old/etc/systemd/system/` (for example `zzz-stability.conf`). Run `sudo systemctl daemon-reload`, then restart the player.

## 5. TuneBox components (each only for hardware you have)

Run these from the cloned repository folder:

| Component | Command |
|---|---|
| Signed updates | `sudo bash deploy/install-ota.sh /etc/daw-one-updater/public.pem preview notify` |
| Display brightness/standby (Waveshare DSI) | `sudo bash deploy/install-display.sh` |
| Power monitoring (INA228/HUSB238) | `sudo bash deploy/install-power.sh` |
| Case and light sensors | `sudo bash deploy/install-sensors.sh` |
| Audio analysis | `sudo bash deploy/install-audio-analysis.sh --detect` (then follow its output) |
| Bluetooth | `sudo bash deploy/install-bluetooth.sh --output plughw:CARD=LouderRaspberry,DEV=0 --verified-output` |
| Room measurement | `sudo bash deploy/install-measurement.sh --output … --verified-output` (as before) |

The power settings were restored in step 4, so the INA228 confirmations do not have to be repeated. Do not run PD requests as part of the installation.

## 6. Check

- `/api/health` reports `ok: true`: `curl -s http://127.0.0.1:3001/api/health`.
- Settings → Device → Sensors shows "SD card & storage" with the new card.
- Install the latest update from the screen once, to confirm installs now work.

## Clone instead (recommended first)

1. On the Mac: `diskutil list`, then `sudo dd if=/dev/rdiskN of=~/tunebox-backup.img bs=4m status=progress`.
2. Write the image to the new card with the Raspberry Pi Imager ("Use custom"; answer **No** to OS customisation).
3. On the Pi: `sudo raspi-config nonint do_expand_rootfs && sudo reboot`.
4. Afterwards, check the clone for damage carried over from the old card:
   - `sudo touch /forcefsck && sudo reboot`, which checks the file system once at boot;
   - `sudo dpkg --verify | head`, which should report few or no changed system files;
   - the storage card in Sensors.
