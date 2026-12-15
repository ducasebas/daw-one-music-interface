# GUI 3.29.4 SETTINGS — one smooth whole

Candidate `2026.12.15-settings.5`, cache 121, based on installed 3.29.3 (main `443da8c`). Light path against `tests/fixtures/ota-3.28.3`: only `src/` (new `src/layout-flip.js` and `src/polish-3-29-4.css`, `src/MusicShell.jsx`, `src/retro-effects.css`, `src/main.jsx`), version, tests and docs change.

## Request

On 15 December 2026, after reporting 3.29.3 installed ("Ja werkt goed"), the owner wrote: "Full screen retro music animatie heeft zwarte balk onderin. En bij wisselen van modus op now playing animeer de elementen op het scherm als ze verplaatst worden, en de pijl op header en footer bewegen niet mee met in en uitklappen. Maak er meer een geheel van. Zijn er nog meer visuele punten die jij opmerkt?" They then asked whether TuneBox might not have the latest version, said the bar covered exactly the player bar, and added: "Nu is dat paarse kader weer niet uitgelijnd met de album art".

## Changes

- **Retro ride panel.** In the clean look the purple text panel shares the cover's grid row, so its top and bottom line up with the album art (before: 161–493 against a 198–534 cover); the effect buttons sit underneath.
- **Black bar.** Not reproduced with 3.29.2 or later in any skin, graphics setting (Full, Smooth, Pi 3) or bar state: the scene covers 0–800 px behind the player bar. Up to 3.29.1 the scene stopped above the player bar, which leaves exactly the dark strip the owner described, so the panel most likely still ran an older version. Not changed; to be confirmed by the owner.
- **Mode changes glide.** `src/layout-flip.js` animates the cover (move and scale), text panel, buttons, visualizer and widgets from their old box to the new one when the visualizer, Retro ride or look changes (FLIP, transform and opacity only, 520 ms). Off with Animations off, the Pi 3 profile and reduced motion. The layout that settles in the first 1.5 s after a start (when the saved settings arrive) does not glide.
- **Arrows move with the bars.** The header arrow follows the header over the same 700 ms curve instead of jumping. The player-bar arrow that appears glides in from where the other arrow was and turns as it goes; a shell flag (`data-footer-moved`, set on the element without a re-render) keeps the old fade-in from replaying.
- **Queue (visual audit).** Numbers and times 18 px (were 11 px), source note 16 px (9 px), remove cross 26 px in a 56 px target (16 px).

## Further visual points (proposals, not in this update)

- The Retro ride label at the bottom right is a dark pill over the player bar; it could fade after a few seconds.
- With widgets in the Retro ride the clock/up-next row sits directly on the road without a backing.
- The footer status line touches the bottom edge of the screen.
- In the simulator the queue note is Dutch in the English interface (simulator text only).

## Validation

- `tests/layout-flip.test.js` (keyframes: cover scales, text moves or fades, nothing for an unchanged box).
- `tests/browser/release-3-29-4.spec.js`: panel aligned with the cover; header arrow mid-way during the slide; player-bar arrow glides both ways with no jump afterwards; visualizer switch animates the cover; nothing animates with reduced motion; readable queue.
- `tests/browser/flow-header.spec.js` and `release-3-29-2.spec.js` unchanged and passing.
