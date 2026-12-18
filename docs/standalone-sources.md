# Standalone listening — GUI 3.28.0 SOURCES

Published preview `2026.12.05-sources.1`, cache 103, requested and separately approved on 5 December 2026. TuneBox can select Spotify Connect or Bluetooth without depending on an external Music Assistant server. Music Assistant can run on a suitable TuneBox or on an existing server. All required review/main checks, signed publication and public-channel verification passed for main `ebe78a1`. Installation and hardware acceptance remain open; no live hardware experiment was performed. [Validation](standalone-sources-validation.md).

## Setup and controls

First start offers independent connections, followed by optional sound and sync setup. Any optional journey can be finished later. The same journeys remain in Settings → Connections. The Music sources sheet changes only the local input and retains other configured connections.

| Choice | Setup | Available music controls |
| --- | --- | --- |
| Spotify Connect | Phone QR, personal Soloist key and official owner-downloaded ARM64 archive; select TuneBox in Spotify | Current song/artwork, source-advertised transport/seek, read-only queue. Queue editing stays in Spotify. |
| Bluetooth | Existing pairing wizard | Source-supported transport and local amplifier volume. No MA library controls. |
| Existing Music Assistant | Server address/token, test, choose the local player, save explicitly | Discover, library, search, queue, rooms, radio and configured MA features. |
| Music Assistant on TuneBox | Capacity check, confirmed software installation, MA account/provider onboarding, explicit server/player connection | The same MA music interface after authenticated connection. |
| No source configured | Source choices and setup | No simulated songs or apparently working library buttons. Local amplifier controls remain independent. |

The wall interface and paired remote use the same source session and capability checks. A stale Spotify button cannot control a replacement source. When playback moves to another Spotify device, TuneBox stops advancing its local clock and asks the user to select TuneBox again. Advertised Free-account/ad restrictions disable only the affected transport action. Unsupported MA/PCM/video controls are absent for Spotify; this implementation does not invent a PCM meter for encrypted Spotify audio.

## Spotify owner setup

1. Open Spotify Connect setup and choose Set up with your phone. The QR opens a narrow setup page on the same local network; it expires after 15 minutes. A new QR revokes the previous link.
2. Follow the official Spotify link to obtain a personal key. Since 3.30.2 TuneBox can fetch the official ARM64 Linux Soloist build itself, or the owner chooses the downloaded `.tar.gz` or `.tar` (a plain tar is compressed on the server). Spotify documents Premium for initial setup. Supply the key on the phone, then explicitly confirm installation.
3. TuneBox installs PulseAudio from the configured system package repository only if required. The background installer verifies the uploaded archive hash, bounded size and ARM64 ELF executable before atomic replacement. Neither the binary nor the key is included in TuneBox source or OTA. The user's download is the provenance decision; the import checks do not claim to authenticate a publisher signature.
4. Choose Use Spotify Connect. Local hardware volume starts at zero. Open Spotify and select TuneBox; then raise the TuneBox volume deliberately.

Soloist builds expire after 90 days. Use Update Spotify software or key with a fresh official download; stop the Spotify input first. Missing, incompatible, expired or failed software produces a recoverable setup state. The key stays in a root-owned, restricted file and is excluded from returned status and raw third-party logs. Factory setup reset also removes the key/login data; it does not erase the separately managed MA server database.

The local master is always the Louder HAT, including on the paired webremote. Spotify's own software volume can additionally attenuate its stream; TuneBox does not force the phone back to 100% or silently increase the amplifier. Source handoff does not raise channel gain or change the speaker power limit.

## Local Music Assistant

The co-hosting policy requires Pi 4/ARM64, at least 3500 MiB OS-visible RAM, 2300 MiB currently available RAM and 10 GiB free storage, known healthy firmware status, CPU temperature below 70°C and acceptable current load. This is TuneBox's admission policy, not a performance guarantee. A host that fails it can still use Spotify Connect, Bluetooth or an existing MA server.

The explicit background job installs Docker/Compose from the OS repository and starts the pinned MA `2.10.15` container. It uses a 2 GiB memory ceiling, low CPU shares, host networking and persistent data, without audio/GPIO/privileged access. Progress remains visible if the wizard is closed; interrupted jobs can be retried. A responding container is called ready only after its own HTTP endpoint responds. An unrelated or custom existing configuration is left unchanged.

The QR then opens MA onboarding on a phone/computer. Create the account, add providers, create an access token and return to the TuneBox wizard. Connect explicitly to `http://127.0.0.1:8095`. If this TuneBox's Squeezelite still points at another server, pause and remove only TuneBox from its group, then use Reconnect this TuneBox player. This confirmed operation changes only the server option of its existing systemd command. It retains MAC, Louder output, sample-rate/buffer options and PCM export; failure or interrupted changes have a rollback journal. Refresh the player list and save the connection. Other servers/accounts and the Rivo output are not migrated.

Local MA installation needs Internet access for the image/packages. Local hosting removes the external-server dependency; streaming providers and Spotify still require their own network/account access. See [local MA details](local-music-assistant.md).

## Audio ownership, restart and updates

Changing input is a serialized, confirmed operation with immediate pending/error feedback. The HAT master is verified and set to zero, the current local player is stopped, and ALSA idleness is checked before the new owner starts. Spotify uses a private PulseAudio socket and only the existing Louder output. Local service state is journaled. If MA is reachable and TuneBox is grouped, the UI asks to remove only TuneBox first; no Rivo/group pause or volume command is sent. An unreachable external MA server does not block independent local input selection.

The selected Spotify input is restored after boot at volume zero, without forced autoplay. Recovery uses the manager's existing volume lane and runs before local Squeezelite/backend startup, preventing competing audio owners. A failed receiver start releases the input and keeps the master at zero. Source-aware keep-playing and MA outage recovery are suspended while an independent input is selected.

Scheduled OTA waits while Spotify is selected, including while paused. A manual install/restart/shutdown first quiesces Spotify at zero, without starting Squeezelite during preparation; the selected input can be recovered after boot. Source-software jobs use the updater lock and are blocked during update/measurement operations. They have visible phases, a 20-minute service deadline, low CPU/IO priority and interruption detection.

## Deliberate system update and remaining acceptance

Baseline is published FOOTER main `ca5f6f1af1b3b4bc90c62d5b508f354a7102f71c`, 771,689-byte main bundle. SOURCES changes the root manager and audio-ownership units, so its maintenance plan is `system`. It retains actual dim confirmation, the 900 MHz install cap, settle intervals, runtime integrity checks, GPU choice, independent amplifier volume and −9 dB channel gains. Installing this OTA itself installs no optional package, downloads no Soloist binary and starts no new source. Optional software installation is a later explicit action.

Before relying on it, the owner must still check a real account connection, HAT audio, source switching/failure, cold boot/power/update recovery, phone setup on the home network and local MA with the actual RAM/library. Cloud fixtures do not certify audio, synchronization, temperature, storage or power stability.

## Primary references, reviewed 5 December 2026

- [MA installation requirements](https://www.music-assistant.io/installation/) and [server 2.10.15](https://github.com/music-assistant/server/releases/tag/2.10.15).
- [Spotify Soloist](https://developer.spotify.com/documentation/soloist), [WebSocket API](https://developer.spotify.com/documentation/soloist/reference/websocket-api), [command line](https://developer.spotify.com/documentation/soloist/reference/command-line) and [downloads/expiry](https://developer.spotify.com/documentation/soloist/reference/downloads-and-updates).
