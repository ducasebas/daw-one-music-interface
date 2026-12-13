# GUI 3.29.1 SETTINGS — Play along

Candidate `2026.12.13-settings.2`, cache 118, based on installed 3.29.0 (main `04b25c9`). Light path against `tests/fixtures/ota-3.28.3`: only interface files change (`src/`, locales, version, tests and docs).

## Report

On 13 December 2026, after installing 3.29.0, the owner reported:
- a room was playing;
- TuneBox showed the note that it must join the room to play along;
- that note had no button, and joining did not work;
- TuneBox could control the Rivo's music but stayed silent itself.

## Cause

3.28.11 added the note "You control {room}. TuneBox is not playing along." It only pointed to Rooms, and Rooms has no way for TuneBox itself to join a playing room:
- **Group rooms** edits the leader's own group;
- the start-up question, the only place that offers the join, appears once per boot.

So selecting the Rivo moved the controls without the sound.

## Change

- **The Play along button.** New `src/PlayAlong.jsx`. When the selected room's leader can take TuneBox (reason `not-joined`), the note on Now Playing and in Rooms shows **Play along** instead of a bare Rooms pointer.
- **One confirmation.** The button opens one confirmation. It reads the current rooms and uses the existing server action `join`, the same as the start-up question, with the same checks:
  - TuneBox is idle and in no other group;
  - the leader is playing and compatible;
  - TuneBox's own volume is within its saved limit;
  - settings are unlocked and the control token is present.
- **When joining is not possible.** If a check fails, the dialog says why: TuneBox is in another group, TuneBox is playing its own music, nothing is playing in the room, the volume is too high, or settings are locked.
- **The playing room keeps the lead.** It stays the leader and keeps its queue and volume; TuneBox never raises a volume.
- **Rooms that cannot take TuneBox.** Incompatible rooms (for example AirPlay) and other cases keep their explanation and the Rooms button.

## Validation

- New `tests/browser/release-3-29-1.spec.js`:
  - the note offers Play along;
  - the dialog sends exactly one confirmed `join` to the Rivo, and the note disappears;
  - a loud TuneBox cannot join until its volume is lowered;
  - an incompatible room shows no Play along.
- Related specs (multiroom, startup-join, 3.28.12/3.28.13 releases, wall), the offline production suite and the unit tests: see the commit report.
- Simulator only. Playing along on the owner's Rivo is not yet confirmed on the Pi.
