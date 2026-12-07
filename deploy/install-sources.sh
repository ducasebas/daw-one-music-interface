#!/usr/bin/env bash
set -euo pipefail
[[ $EUID == 0 ]] || exit 1
repo=$(cd "$(dirname "$0")/.." && pwd)
stage=$(mktemp -d /usr/local/lib/.daw-one-sources.XXXXXX)
trap 'rm -rf "$stage"' EXIT
id dawspotify >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin dawspotify
usermod -aG audio dawspotify
install -d -m 755 /usr/local/lib/daw-one-spotify /usr/local/lib/daw-one-control/deploy/sources
for file in import-soloist.py launch.mjs; do
  python3 "$repo/deploy/host-files.py" file "$repo/deploy/sources/$file" "/usr/local/lib/daw-one-control/deploy/sources/$file"
done
install -d -m 2751 -o root -g dawone /run/daw-one-spotify
install -d -m 750 -o root -g dawspotify /etc/daw-one-spotify
install -d -m 700 -o dawspotify -g dawspotify /var/lib/daw-one-spotify /var/cache/daw-one-spotify
install -d -m 700 -o dawone -g dawone /run/daw-one-source-upload
cat > "$stage/daw-one-sources.conf" <<'CONF'
d /run/daw-one-spotify 2751 root dawone -
d /run/daw-one-source-upload 0700 dawone dawone -
CONF
python3 "$repo/deploy/host-files.py" file "$stage/daw-one-sources.conf" "/etc/tmpfiles.d/daw-one-sources.conf"
cat > "$stage/audio.pa" <<'CONF'
load-module module-native-protocol-unix socket=/run/daw-one-spotify-audio/native auth-anonymous=1
load-module module-alsa-sink device=plughw:CARD=LouderRaspberry,DEV=0 sink_name=tunebox_spotify tsched=0
set-default-sink tunebox_spotify
CONF
python3 "$repo/deploy/host-files.py" file "$stage/audio.pa" "/etc/daw-one-spotify/audio.pa"
cat > "$stage/daw-one-spotify-audio.service" <<'UNIT'
[Unit]
Description=TuneBox private Spotify audio output
After=sound.target daw-one-output-init.service
[Service]
Type=notify
TimeoutStartSec=10
User=dawspotify
Group=dawspotify
SupplementaryGroups=audio
RuntimeDirectory=daw-one-spotify-audio
RuntimeDirectoryMode=0700
Environment=PULSE_RUNTIME_PATH=/run/daw-one-spotify-audio
ExecStartPre=/usr/bin/sha256sum --strict --check --quiet /usr/local/lib/daw-one-spotify/host.sha256
ExecStart=/usr/bin/pulseaudio --daemonize=no --exit-idle-time=-1 --use-pid-file=no --disallow-exit -nF /etc/daw-one-spotify/audio.pa
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
RestrictAddressFamilies=AF_UNIX
MemoryMax=128M
UNIT
python3 "$repo/deploy/host-files.py" file "$stage/daw-one-spotify-audio.service" "/etc/systemd/system/daw-one-spotify-audio.service"
cat > "$stage/daw-one-spotify.service" <<'UNIT'
[Unit]
Description=TuneBox owner-installed Spotify Connect
Requires=daw-one-spotify-audio.service
After=daw-one-spotify-audio.service network.target
[Service]
User=dawspotify
Group=dawspotify
ReadWritePaths=/var/lib/daw-one-spotify /var/cache/daw-one-spotify
Environment=PULSE_SERVER=unix:/run/daw-one-spotify-audio/native
ExecStartPre=/usr/bin/sha256sum --strict --check --quiet /usr/local/lib/daw-one-spotify/host.sha256
ExecStart=/usr/bin/node /usr/local/lib/daw-one-control/deploy/sources/launch.mjs
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
MemoryMax=384M
UMask=0077
UNIT
python3 "$repo/deploy/host-files.py" file "$stage/daw-one-spotify.service" "/etc/systemd/system/daw-one-spotify.service"
cat > "$stage/daw-one-source-software.service" <<'UNIT'
[Unit]
Description=TuneBox explicitly requested source software installation
After=network-online.target
[Service]
Type=oneshot
ExecStart=/usr/bin/flock -w 30 /run/daw-one-update.lock /usr/bin/node /usr/local/lib/daw-one-control/deploy/manager/source-software-job.mjs
TimeoutStartSec=20min
Nice=19
IOSchedulingClass=idle
CPUQuota=50%
MemoryMax=512M
PrivateTmp=yes
ProtectHome=yes
UMask=0077
UNIT
python3 "$repo/deploy/host-files.py" file "$stage/daw-one-source-software.service" "/etc/systemd/system/daw-one-source-software.service"
cat > "$stage/daw-one-source-recovery.service" <<'UNIT'
[Unit]
Description=Restore local audio ownership after an interrupted Spotify session
ConditionPathExists=|/var/lib/daw-one-manager/spotify-restore.json
ConditionPathExists=|/etc/daw-one-spotify/config.json.selected
ConditionPathExists=|/var/lib/daw-one-manager/player-server-pending.json
Wants=daw-one-manager.service daw-one-output-init.service
After=daw-one-manager.service daw-one-output-init.service sound.target
Before=tunebox-player.service squeezelite.service daw-one.service
[Service]
Type=oneshot
RemainAfterExit=yes
ExecStartPre=/usr/bin/sha256sum --strict --check --quiet /usr/local/lib/daw-one-control/manager.sha256
ExecStart=/usr/bin/node /usr/local/lib/daw-one-control/deploy/manager/source-recover.mjs
TimeoutStartSec=30
NoNewPrivileges=yes
PrivateTmp=yes
ProtectHome=yes
UNIT
python3 "$repo/deploy/host-files.py" file "$stage/daw-one-source-recovery.service" "/etc/systemd/system/daw-one-source-recovery.service"
for unit in tunebox-player.service squeezelite.service daw-one.service; do
  install -d -m 755 "/etc/systemd/system/$unit.d"
  cat > "$stage/70-source-recovery.conf" <<'UNIT'
[Unit]
Wants=daw-one-source-recovery.service
After=daw-one-source-recovery.service
UNIT
  python3 "$repo/deploy/host-files.py" file "$stage/70-source-recovery.conf" "/etc/systemd/system/$unit.d/70-source-recovery.conf"
done
for unit in tunebox-player.service squeezelite.service; do
  cat > "$stage/71-source-owner.conf" <<'UNIT'
[Unit]
ConditionPathExists=!/etc/daw-one-spotify/config.json.selected
UNIT
  python3 "$repo/deploy/host-files.py" file "$stage/71-source-owner.conf" "/etc/systemd/system/$unit.d/71-source-owner.conf"
done
sha256sum /etc/daw-one-spotify/audio.pa /etc/systemd/system/daw-one-spotify-audio.service /etc/systemd/system/daw-one-spotify.service /usr/local/lib/daw-one-control/deploy/sources/launch.mjs > "$stage/host.sha256"
python3 "$repo/deploy/host-files.py" file "$stage/host.sha256" /usr/local/lib/daw-one-spotify/host.sha256
systemctl daemon-reload
# No packages are installed and no input or receiver is started by this host refresh.
