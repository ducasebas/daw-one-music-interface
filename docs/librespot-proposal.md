# Proposal: Spotify Connect without a personal key (librespot)

Status: **research only, nothing built.** Requested by the owner on 7 December 2026 ("Zoek librespot uit"). The decision is the owner's.

## Why

The current Spotify route (Soloist, 3.28.0) needs a personal key and an owner-downloaded archive that expires every 90 days. Open-source Spotify Connect receivers need neither.

## Candidates (checked 7 December 2026)

| | librespot (Rust) | go-librespot (Go) |
| --- | --- | --- |
| Project | librespot-org; used by Raspotify, Volumio, moOde and Music Assistant's Spotify Connect plugin | community port; has a small local control API (status, play, pause, volume, events) |
| Latest seen | v0.8.0 on the releases page (date not confirmed) | v0.10.7, 18 November 2026 |
| Login options | zeroconf (the Spotify app logs the device in), OAuth | zeroconf, **device_auth**: Spotify shows a short code that you enter at spotify.com/pair, no browser on the device |
| Licence | MIT | GPL-3.0 |

Both need **Spotify Premium**.

## What it could look like on TuneBox

- **Zeroconf:** TuneBox simply appears in the Spotify app on the same Wi-Fi. There is no setup screen at all.
  - A third-party project reports that since late October 2026 Spotify clients log in to zeroconf devices without the credentials blob go-librespot needs, so the login times out (go-librespot issue #433).
  - This is one source and is not verified here.
- **device_auth (pair code):** TuneBox shows a QR code to spotify.com/pair together with the code.
  - The owner scans it, logs in on the phone and confirms. This is the "Spotify via QR" the owner asked for.
  - It is paired once per account. Afterwards TuneBox appears for that account on any network, and the credentials stay on the device.
- The go-librespot local API maps cleanly onto the existing standalone source model: now playing, artwork, transport and volume.
- The master volume stays the local Louder HAT, as for Soloist.

## Costs and risks

- **Unofficial.** These clients are reverse-engineered and are not covered by Spotify's developer terms. Spotify can break them at any moment.
  - In 2025 and 2026 there were repeated breakages: password login removed, token/TOTP changes and audio-key errors, according to the librespot and Raspotify issue trackers.
  - Fixes usually come from the community within days to weeks. Spotify on TuneBox could stop working in the meantime.
- **System update.** It needs a new host binary, a systemd unit and audio routing. That means full system maintenance, not the light path, so it needs the deliberate system-update plan from AGENTS.md. The calm-install rules and the Pi power history apply.
- **Maintenance.** Each upstream fix means a new signed release and another system update.
- **Licence.** go-librespot is GPL-3.0, so redistributing the binary in the public OTA brings GPL obligations: source offer and licence text. librespot (MIT) is simpler.

## Recommendation

1. Keep Soloist as the official route.
2. If the owner wants this, add go-librespot as an optional second Spotify source labelled clearly as a community receiver, with device_auth as the default login (QR plus code on the screen). Use zeroconf only if it turns out to work again.
3. Steps:
   - build and test the ARM64 binary and the UI locally first;
   - write a system-update plan;
   - then the owner approves the update;
   - a first try on the Pi is a hardware/system step and needs the owner's separate go-ahead.

## Sources

- [librespot releases](https://github.com/librespot-org/librespot/releases)
- [librespot authentication docs](https://github.com/librespot-org/librespot/blob/dev/docs/authentication.md)
- [go-librespot](https://github.com/devgianlu/go-librespot)
- [Third-party report of the zeroconf blob change (v2.4.0 release notes)](https://github.com/herbertkokholm/homepod-spotify-connect/releases/tag/v2.4.0)
- [Raspotify issue #757](https://github.com/dtcooper/raspotify/issues/757)
- [librespot issue #1623](https://github.com/librespot-org/librespot/issues/1623)
- [librespot issue #1475](https://github.com/librespot-org/librespot/issues/1475)
