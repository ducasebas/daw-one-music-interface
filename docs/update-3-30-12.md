# GUI 3.30.12 · LIKES

Candidate `2027.01.02-likes.14`, cache 142, based on published 3.30.11 (main `70c6133`). **Light update**: no host file changes (nothing under `deploy/`), so the installed planner takes the light path.

## Why (owner, 2 January 2027)

"Het unlocken van het scherm gaat soms haperig. Hartje bij now playing veel te klein en niet in stijl van de andere knoppen. Meespelen met huidige groep mag duidelijker en niet zelf via rooms maar als pop-up. … Keyboard werkt haperig, moet echt smoother."

## What changes

- **Smooth profile without live blurs** (`src/smooth-3-30-12.css`). The Pi runs the `smooth` graphics profile, but the full-screen backdrop blurs were only switched off for the legacy `pi3` profile. Under `smooth` the keyboard sheet, every dialog backdrop (pop-ups, power, notifications, rooms) and the glass volume pop-up now use a dense plain veil; key shadows, the key-bubble shadow, the keyboard top animation, the PIN pad's press transform and the PIN-dot pop are off. Other profiles are unchanged.
- **Keyboard** (`src/TouchKeyboard.jsx`). Every field shows its typed text from local state at once; the page hears the change inside `startTransition`, so a key press no longer waits for the whole page to re-render.
- **Unlock** (`src/UnlockPanel.jsx`, `src/SettingsHub.jsx`). The PIN is kept inside the unlock card, so a digit re-renders only the card, not the settings hub.
- **Heart** (`src/LikeTrack.jsx`, `src/like-track.css`, `src/MusicShell.jsx`). The like button is the first button in the row under the seek bar, with the size and shape of video, visualizer and share (76×60 on the wall panel, was 48×52 next to the source chip). A saved song shows an accent border and fill; save feedback sits under the row.
- **Play along as a pop-up** (`src/PlayAlong.jsx`, `src/MusicShell.jsx`). When you control a room TuneBox is not part of, the Play along question opens by itself, once per room until the next start, and never over another open dialog. Cancel keeps it closed; the note's Play along button opens it again.
- **Start-up question** (`src/StartupJoin.jsx`). "Music is already playing" opens once as a pop-up again (3.28.13 had moved it to the tray only); after closing it stays in the tray as before.

## Not changed

Joining rules, volume check, confirmation and server requests are the same. No new settings.

## Tests

- `tests/browser/music-likes.spec.js`: the heart is at least 60×52 on all six skins; selectors follow the new markup.
- `tests/browser/release-3-29-1.spec.js`, `release-3-29-12.spec.js`: Play along opens by itself, stays closed after Cancel, and the note's button reopens it.
- `tests/browser/startup-join.spec.js`: the start-up question pops up once, then waits in the tray.
- `tests/smooth-3-30-12.test.js`: the smooth profile drops the live blurs, and keyboard and unlock keep typing local.
