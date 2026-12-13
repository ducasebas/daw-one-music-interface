# Retro visual effects — addition to the local 3.29.0 candidate

Keep the normal Now Playing view, album, title and controls. The owner clarified that this is not a separate full-screen mode. Retain the existing Visual effects on/off preference and button. The owner approved publishing the expanded 3.29.0 candidate on 13 December 2026; see [release history](release-history.md). Required CI and physical acceptance remain separate.

## Direction and references

- [Audiosurf](https://store.steampowered.com/app/12900/AudioSurf/): the official description says the music determines the shape, speed and mood of a ride along a highway of coloured blocks. This closely matches the described reference game; its identity is not confirmed by the owner.
- [Audiosurf 2](https://store.steampowered.com/app/235800/Audiosurf_2/): its official description also covers dodging spikes in Ninja mode.
- [MilkDrop for Winamp](https://www.geisswerks.com/milkdrop/): the original visualizer uses sound waves and beat detection for psychedelic visuals. Used as a reference for colour and continuous movement, not as a bundled engine.

These pages and their official screenshots were inspected on 12 December 2026. No game code, screenshots, music, textures or third-party visualizer engine is distributed. The artwork is an original small 2D perspective road, striped sun, mountains, lane blocks and band-reactive edge columns.

## Implementation

- The canvas stays inside Now Playing. A coloured sky replaces the repeated near-black wash; a local purple tint behind song text preserves readability. Genre metadata retains the existing palette selection, now from the current queue item.
- A cached sky and three batched tile paths avoid repeated gradients and per-vertex allocation. Canvas pixels are capped independently of display DPR: 960×600 maximum at 60 fps, Smooth 720×450 at 30, legacy Pi 3 560×350 at 20. These are upper budgets, not measured Pi frame rates.
- Frame deadlines accumulate on cadence. Comparing each rAF timestamp only with the previous draw made the old nominal 30 fps fall to roughly 22 fps under normal frame jitter in the browser fixture.
- Only one visual display requests the existing local PCM feed. While effects run, the ordinary meter and its switch are paused/hidden; turning effects off restores the saved meter mode. No audio route, capture settings, native analysis rate or source service is changed.
- The measured beat detector also accepts clear mid/high-frequency onsets. It rejects steady signal/noise, duplicate captures and stale data. Presentation uses the same bounded delay and calibrated preferences as the meters; track/source/seek/pause discontinuities clear old history. No future note chart or synthetic BPM clock is claimed.
- Disabled or suspended PCM stays disabled. Without measurements the scene moves calmly and says it needs audio measurement for beats. Capturing data is never enabled automatically.
- Pause, local mute, screen rest, a hidden tab, leaving Now Playing and update preparation stop animation work. Reduced motion paints one static lit scene and performs no PCM polling; resizing that scene must not leave a black canvas.
- The broader shutdown test also exposed an existing input-lock race between preparation and shutdown overlays. A small shared input guard now keeps the application blocked until the last overlay releases it, in either order. The real shutdown commands, hold duration and installer steps are unchanged.

Preserve the accepted 3.28.3 host payload, original signing key, calm installer, existing volume/readback and automatic sound make-up. All changes remain in the local 3.29.0 SETTINGS candidate.
