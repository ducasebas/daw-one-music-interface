# GUI 3.28.11 RECOVERY — "not playing along" note, unlock animation, install timer

Candidate `2026.12.09-recovery.10`, cache 114, based on published 3.28.10 (main `0fb4234`). Light path against `tests/fixtures/ota-3.28.3`: no host or manager files change.

## Request

On 9 December 2026, after 3.28.10:

> "ik kom niet in de groep die nu al speelt" — the "Muziek" group (earlier "Overal") now plays over AirPlay from Music Assistant. The listen-along question did not appear. Selecting the group made the controls follow, but there was no sound.

The owner agreed to a note ("ja doe maar"), and added:

> "unlock animatie verbeteren, is nu lelijk en niet geanimeerd" · "de timer van de installatietijd verifieren"

## Selected group without TuneBox

**Cause.** Selecting a room only controls it. To hear it, TuneBox must be a member of the group. Music Assistant cannot put a Squeezelite player (TuneBox) in one synchronized group with AirPlay players, so TuneBox could not join "Muziek". For the same reason, the listen-along question never offered it.

**Change.**
- New `shared/listening.js` works out, read-only, when the selected room's group does not include TuneBox, and why. It reuses `groupCandidate`:
  - incompatible (for example AirPlay);
  - the room cannot take extra players;
  - TuneBox leads its own group;
  - TuneBox is in another group;
  - TuneBox's player is offline;
  - the room is compatible but TuneBox has not joined it.
- The server adds this as `listening` to the snapshot.
- Now Playing shows "You control Muziek. TuneBox is not playing along." with the reason and a Rooms button. Rooms shows the same note under the selected room.

Nothing is grouped or played automatically.

## Unlock animation

`src/UnlockPanel.jsx` and `src/polish-3-28-9.css` replace the plain lock screen with one card:
- the card rises in;
- the lock pulses while the PIN is checked;
- six PIN dots fill as you type (four required, two optional);
- a wrong PIN shakes the dots once;
- on success the shackle lifts, "Unlocked" shows, and the card fades into Settings after 0.7 s.

"Done" on the number pad only closes the keyboard, as before; Unlock confirms. (An earlier draft unlocked on "Done"; CI showed that it disabled the Unlock button under existing flows, so it was removed.) The PIN rules, the retry wait and recovery are unchanged.

The animations use no persistent transform, so the docked keyboard stays full width at the bottom of the screen. With reduced motion, the card appears and disappears without animation.

## Install timer

**Checked.** The device measures elapsed time on its own uptime: `deploy/ota/update.mjs` records it, and `server/update-timing.js` turns it into `elapsedMs` within the same boot. That measurement is correct and immune to clock changes. The estimate is the median of the last five real installs on this TuneBox.

**Bug.** The update sheet showed the last `elapsedMs` as is. The timer therefore stood still between status reads, and for longer while the services restarted and no status arrived.

**Change.** `src/DeviceUpdates.jsx` stamps each reading with the time it arrived. `shared/update-expectation.js` adds the time since that reading, so the timer counts every second, also through a restart, and stops once the install is finished.

The independent progress page of the updater (`deploy/manager/progress.html`) is a host file and stays unchanged; it already counts from the start time.

## Tests

- New `tests/listening.test.js`:
  - AirPlay group gives incompatible;
  - no note when TuneBox is selected, is in the group, or leads it;
  - a compatible room TuneBox has not joined gives "join in Rooms".
- `tests/device-readiness.test.js`: the timer counts on from the last reading, also during a restart, and stops when finished.
- New `tests/browser/unlock-3-28-11.spec.js`:
  - the card shows six empty dots, and four fill;
  - a wrong PIN shakes the dots and shows "Incorrect PIN";
  - the keyboard is centred at the bottom of the screen;
  - Unlock confirms, "Unlocked" shows, and the card gives way to Settings.

## Not covered

- Not tried on the physical panel.
- Whether "Muziek" can include TuneBox depends on the group type in Music Assistant (for example a universal group). That is a setting in Music Assistant, not in TuneBox.
- No hardware, gain, EQ, PD or install-flow changes.
