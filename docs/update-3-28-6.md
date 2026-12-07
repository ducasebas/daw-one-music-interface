# GUI 3.28.6 RECOVERY — player bar auto-hide, sliding menu, aligned visualizer

Candidate `2026.12.07-recovery.5`, cache 109, based on published 3.28.5 (main `b9a8b00`). Requested by the owner on 7 December 2026. The request asked for a footer that can hide by itself (configurable, default after 10 seconds), brought back by tapping where it was, with a nice animation; a menu bar that only slides up instead of fading; rounder and clearer arrows for both pulls; and better alignment of the visualizer and the right side of Now Playing. Light path against installed 3.28.3 (`tests/fixtures/ota-3.28.3`): no host or manager files change.

## Player bar auto-hide (wall panel, Now Playing)

`src/MusicShell.jsx`, `src/autohide.css`, `shared/settings.js` (`footerAutoHide`), `src/SettingsHub.jsx`.

- On Now Playing the player bar slides down out of view after a period without touch. The default is 10 s. Settings → Display → *Hide the player bar when idle* offers Never, 5, 10, 20, 30 or 60 s.
- Any touch on the screen restarts the idle time. Restarting only resets a timer; it does not re-render the screen, so a volume drag is never disturbed.
- The bar does not hide while the volume pop-up is open, and it is always shown on the other pages, during screen rest wake-up, and when a message, notice or offline state appears.
- A tap anywhere in the area where the bar was (the bottom 178 px) brings it back. A round pill with an upward arrow marks the place.
- While hidden, the bar is `inert`, so its buttons cannot be pressed by accident.
- The slide takes 460 ms with the skin's animations on and is instant with animations off or reduced motion.

## Menu bar: slide only

- The hidden menu bar now slides up as a whole, with its background, instead of fading its contents. Nothing becomes transparent.
- A tap in the top 72 px still brings it back (3.26.1 behaviour), as does the pull.

## Pulls: rounder and clearer

- Both pulls are the same pill: 160 × 44 px (40 px tall under a shown menu bar), fully round ends, a 2 px border, the skin's surface colour, a soft shadow, and a thicker chevron (stroke 2.6).
- The menu pull sits 12 px from the top when the menu is hidden and just under the menu bar when it is shown; the player pull sits centred at the bottom.

## Now Playing with the visualizer on

`src/now-playing-clean.css`.

- Before: the video and visualizer buttons stretched into wide buttons at the top of the right column, and the visualizer below them did not line up with the cover.
- Now: the action buttons sit under the seek bar in the text column, as compact 76 × 60 buttons, the same as without the visualizer. The visualizer fills the right column exactly from the cover's top to its bottom (both 300 px, measured at 1280 × 800); the visualizer column keeps its earlier 512 px width so the PCM spectrum stays large.
- Layouts with widgets or video keep their earlier arrangement.

## Answered question

- The seek bar thumb has no shadow: it is a 23 px circle with a 3 px accent border (`src/flow.css`).

## Fix found during the work

- The footer must not get `will-change: transform`: that would make it the containing block of the fixed volume pop-up and move the pop-up out of place. The release-3-26 volume cap test caught this.

## Tests

- New `tests/browser/footer-autohide.spec.js`: hide after the chosen time, `inert`, round pill, tap in the old area restores; touches restart the time; Never keeps the bar; other pages keep the bar; default 10 s.
- `tests/browser/release-3-26.spec.js`: the hidden menu bar slides fully out with opacity 1 and a top tap still brings it back.
- `tests/core.test.js`: default `footerAutoHide: 10`. `tests/release-3-26.test.js`: label 3.28.6.

## Not covered

- Physical readability and the feel of the animation on the Pi are not confirmed. No hardware, gain, PD or install-flow changes.
