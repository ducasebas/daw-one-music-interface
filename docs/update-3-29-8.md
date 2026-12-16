# GUI 3.29.8 SETTINGS — no count lights, no tempo note

Candidate `2026.12.16-settings.9`, cache 125, based on installed 3.29.7 (main `72d1393`). Light path against `tests/fixtures/ota-3.28.3`.

Only client files change: `shared/settings.js` (not a host file), `src/BeatLooks.jsx`, `src/beat-looks.css`, `src/MusicShell.jsx`, `src/SettingsHub.jsx` and `src/VisualEffects.jsx`. Version, locales, tests and docs change too. No host file, no `deploy/ota` file and no dependency changes.

## Request

On 16 December 2026 the owner reported 3.29.7 installed and working, and asked: "haal de measuring tempo melding en de 4 bolletjes weg".

## Changes

- **Count lights removed.** The lamps on the time row, their tempo label, their style and their switch under Settings → Visualizer → Beat effects are gone; the `beatCount` preference is no longer kept.
- **No "measuring tempo…" note.** It is gone from Now Playing and from the Retro ride label, which still shows the tempo once it is locked.
- The pulse ring and the breathing light are unchanged. The measured bar length (3.29.7) still decides beat one for them; the ring carries it as `data-meter` for checks.

## Validation

- `tests/beat-looks.test.js` and `tests/core.test.js`: the preference defaults no longer include `beatCount`.
- `tests/browser/beat-looks.spec.js`: ring and glow animate on the locked tempo with a bar of four, and a waltz is measured in three; no count lights and no tempo note on Now Playing; Settings offers only the ring and the glow.
- Physical feel on the panel is for the owner to confirm.
