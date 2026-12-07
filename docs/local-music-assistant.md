# Optional Music Assistant server on the Pi

Choose an existing MA server or install a separate server on an eligible TuneBox. The TuneBox backend, Squeezelite audio player and MA server are distinct services. Installing one does not install or migrate the others. Since the local SOURCES candidate, both choices are available through first start and Settings → Connections. [Standalone setup](standalone-sources.md).

Official [installation requirements](https://www.music-assistant.io/installation/), reviewed again 5 December 2026: 64-bit OS, Pi4 or newer/equivalent, minimum 2 GB RAM; 4 GB+ recommended when running other software. The Pi3 B+ is not offered a local server. TuneBox uses a **stricter co-hosting policy** for the kiosk plus server: Pi4, OS-visible RAM >=3500 MiB (4 GB class), currently available RAM >=2300 MiB, >=10 GiB free data storage, measured CPU temperature below 70 C, known firmware flags without current undervoltage/throttling, and one-minute load <=half the CPU core count. These are engineering admission choices, not manufacturer safety thresholds or performance guarantees. Historical flags alone do not reject a healthy current state.

## Automatic installer choice

`deploy/install.sh` now defaults to `--target auto`. It detects Pi3 B+ or Pi4 from the device-tree model; unknown boards fail. ARM64 VMs still require explicit `--target vm`. Pi3 uses the existing lightweight UI profile and requires `--prebuilt`.

After the app install, eligible interactive Pi4 installations offer a **default-no** question. Non-interactive runs do not install MA implicitly. Options:

```sh
sudo bash deploy/install.sh --target auto --prebuilt --music-assistant ask
sudo bash deploy/install.sh --target auto --prebuilt --music-assistant skip
```

Only choose explicit `--music-assistant install` if you intend to add a new server. An unsuitable host is rejected before application installation changes. A capacity snapshot cannot predict large-library import, transcoding, storage wear or graphics load; repeat tests with kiosk/audio running before relying on the combined system.

## Docker prerequisite and standalone use

The GUI's confirmed source-software job installs Docker and Compose from the configured Debian package repository, then runs the bounded local-server helper. It never uses a downloaded root installer script. Progress and interrupted/failed states remain visible; package installation is not part of OTA maintenance. No Docker daemon is needed for the normal remote-MA client or independent Spotify Connect.

For standalone command-line use of the helper below, install Docker/Compose first through the OS package repository or [Docker's Debian instructions](https://docs.docker.com/engine/install/debian/) for the actual OS release. Confirm `sudo docker info` and either `sudo docker compose version` or `sudo docker-compose version` work. The helper itself does not install these prerequisites.

From a trusted extracted release or checkout on the Pi:

```sh
bash deploy/music-assistant-local.sh --assess pi4
sudo bash deploy/music-assistant-local.sh --offer pi4
```

The helper checks resources and only starts a server after explicit consent, existing Docker/Compose, an available web port and no conflicting configuration. It can retry its own unchanged configuration; custom/foreign configurations are left untouched. If Docker or image startup fails, the app install does not become proof of a working MA server.

The optional Compose file pins `ghcr.io/music-assistant/server:2.10.15`, with host networking, a 2 GiB memory ceiling, low CPU shares, a 256 PID limit, restart policy and persistent `/data`. A version tag is not an immutable digest; it deliberately avoids a moving `latest` upgrade. It does not add privileged mode, in-container network mounts or access to Pi GPIO/audio devices. Review any later extra privileges separately.

## What is installed and what is not

- `/etc/daw-one/music-assistant.compose.yml`
- Persistent `/var/lib/daw-one/music-assistant` data
- Container `daw-one-music-assistant`

Host networking allows discovery on the trusted local network; do not expose the server to the Internet. MA's web endpoint is normally port 8095; provider/stream ports and reachable addresses need separate checks. The script does not alter a running NUC, import its database, copy tokens, change `/etc/daw-one.env`, select a player or enable autoplay. Avoid two independently configured servers competing for the same Squeezelite player.

Complete MA onboarding, configure accounts/providers/players and then explicitly point TuneBox at the chosen server with a server-side token. The wizard also offers a confirmed reconnection of only this TuneBox's existing Squeezelite command; it preserves player identity and output and starts with hardware volume zero. A responding HTTP endpoint is not authenticated playback or audio validation. Retain server-data backups before upgrades; the own-player rollback journal is not a MA database backup.

## Logs and removal

```sh
sudo docker logs --tail 80 daw-one-music-assistant
sudo docker compose -p daw-one-ma -f /etc/daw-one/music-assistant.compose.yml stop
```

To remove the container after reviewing the configuration, use the same Compose command with `down`; data is intentionally retained. Do not delete the data directory unless you intend to erase that server's library/configuration. None of this enables real amplifier control.
