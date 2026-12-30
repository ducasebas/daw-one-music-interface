# GUI 3.30.7 · LIKES

Based on published 3.30.6 (main `417fb0e`). Light path: no `deploy/` or host files change; the planner stays at `none` against `tests/fixtures/ota-3.28.3`.

## Why

On 30 December 2026 the owner asked to finish the GUI: a fancier volume slider ("bij het slepen de sleep knop groter animeren"), a nicer and clearer footer, transitions where they were still missing, and, on every screen, better alignment, as little scrolling as possible ("alleen scrollen als het echt niet anders kan, zoals queue of grote instellingen items") and clear text.

## What changes

All styling is in `src/polish-3-30-7.css`; only opacity, transform, scale and colours animate, and Animations off or reduced motion switch them off.

- **Volume pop-up:** a thicker lit track with a gradient fill, quarter marks under it, and a knob that grows (×1.55, springy) while a finger holds it, turns accent-coloured and shows the level inside it. `TouchVolume` sets `data-dragging` on the slider during a gesture (not React state, so no extra renders) and renders the number in the thumb only for the pop-up.
- **Player bar:** a soft surface and a line that glows in the middle; the volume as a thin level line under − and + (no percentage, as chosen in 3.28.5); the info button in the same square style as − and + on every page; a soft glow around Play while music plays; the status line as a label with a coloured dot (no dot while a command is pending, as the feedback stays on the pressed button) instead of a bare line at the screen edge.
- **Transitions:** new titles, artists and albums fade up after a track change (`TrackText` remounts per text, not on the first text), and so does the small Now Playing summary in the player bar; menu tabs, library filters and settings tabs change colour smoothly; settings fields settle in on a tab change; search results rise in; check boxes and the seek thumb respond to a press.
- **Alignment:** every page starts 16 px under the menu; on Now Playing the cover (384 px) is as tall as the source chip, title, seek bar and buttons beside it; in the queue the current song's columns line up with the others (accent edge drawn inside the row, same spacer width as the remove button).
- **Less scrolling:** queue rows 84 px instead of 101 px; a styled search field and button; on settings pages the repeated page title is hidden (the menu and tab already name it), pages without tabs drop the empty tab row, the save row is 52 px instead of 76 px and sits just above the Now Playing row (clear of the swipe strip that brings the player bar back), slider values sit on their label's line, and the Updates summary and the top of Device → System are tighter. Main screens no longer scroll in the simulator; 13 of 29 settings pages fit without scrolling, and pages with long lists (Sensors, Developer, Screen rest, Appearance, Visualizer, Video) still scroll.

## Not verified

- On the wall panel itself: measured in Chromium at 1280×800 with the simulator.
