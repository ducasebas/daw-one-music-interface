# GUI 3.28.13 RECOVERY — notification centre, calmer bars, music first

Candidate `2026.12.09-recovery.12`, cache 116, based on published 3.28.12 (main `8ed64c6`). Light path against `tests/fixtures/ota-3.28.3`: no host or manager files change.

## Request

On 9 December 2026, while 3.28.12 was in CI:

> "De pop-up melding om bij de groep te komen en alle andere soort meldingen moeten natuurlijk wel via notificatie centrum gaan. Ik vind ook het in en uitklappen van header en footer te snel gaan, zet default wat langer. Bij het aantikken van een album moet alles wel ingeklapt blijven. Laten we de laatste puntjes op de i zetten en het instellen van de box zo makkelijk mogelijk maken. Focus op muziek"

Asked how prompts should behave, the owner chose **notification centre only**. Asked what "easier setup" means, the owner chose **an empty state that leads to music**.

## Prompts and messages go to the notification centre

- New `src/notice-bus.js`: a small in-page store. Prompts and messages post an entry, and the wall's notification tray (`WallControls`) shows posted entries first, with their own action buttons.
- **Join a playing group (`StartupJoin`).** It no longer pops up a dialog.
  - It posts "Music is already playing" ("Back to {room}?" after a measurement), with the detail "Playing in {rooms}. Listen here too?" and two actions: **Listen together…** and **Keep separate**.
  - The bell gets its attention dot, and over a collapsed menu the bell drops in.
  - Listen together… opens the full choice, with the same checks as before (volume, lock, stale state). Cancelling that dialog returns to the notice.
  - Keep separate remembers the choice for this boot, as before.
- **Shell messages** (for example "MA command failed"): on the wall they become a "Message" entry with Dismiss. They no longer pull the hidden player bar back. A lost connection still shows the bar, because its status line explains it.
- While the tray is open, the shown page stays on the same notice when another one arrives.

## Calmer bars

The header and the player bar now slide over 0.7 s with a soft ease. Before, they took 0.42 s and 0.46 s.

## Album tap keeps the bars collapsed

Since 3.28.12, a touch no longer reveals hidden bars. 3.28.13 adds a Music Assistant test: flipping the cover there and back keeps both bars collapsed.

## Music first when nothing plays

When Music Assistant reports nothing playing, Now Playing shows "Nothing is playing yet. Where shall we start?" with five large tiles:
- Playlists, Radio, Favourites and Albums open My music on that kind.
- Search opens Search.

The empty seek bar ("0:00 … Live") is hidden in that state.

## Validation

- Unit tests: 776/776.
- New `tests/browser/release-3-28-13.spec.js`:
  - album flip in Music Assistant keeps both bars hidden;
  - a message goes to the tray and does not reveal the bar;
  - the bars have a 0.7 s transition;
  - the empty-state tiles open the right library kind and the seek bar is hidden.
- `tests/browser/startup-join.spec.js`: the existing journeys open the question from the tray. A new test confirms it never pops up by itself and that Keep separate clears it.
- Simulator only. Behaviour on the Pi is not yet confirmed by the owner.
