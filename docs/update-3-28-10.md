# GUI 3.28.10 RECOVERY — group controls, local volume when joining, back to the group, HDMI cursor

Candidate `2026.12.09-recovery.9`, cache 113, based on installed 3.28.9 (main `0e32ddd`). Light path against `tests/fixtures/ota-3.28.3`: no host or manager files change.

## Request

On 9 December 2026, after installing 3.28.9, the owner reported:

> "ja het werkt, volume blijft nu gelijk lijkt het. probleem: bij sound setup terug naar de spelende groep muziek vanuit tb werkt niet. en cursor is weer in beeld"

After a reboot everything worked again. Then:

> "alleen bij het vragen of ik mee wil spelen met de muziek staat tb volume 100, dat is nog ma denk ik, verander dat naar lokaal volume. wat voor verbeteringen wil je bouwen? wat heeft zin? kun je meer bugs vinden?"

> "verder kan ik geen muziek skippen vanuit tb? is dat omdat rivo de hoofd speler is? check het"

## Skip, pause and play while listening along

**Cause.** After joining Rivo, TuneBox stays the selected player but is a group member. A member has no queue of its own. TuneBox shows Rivo's queue, but it sent play, pause, next, previous and seek to its own player id, and Music Assistant refused them ("Music Assistant command failed; command was not retried").

**Change.** `server/ma-service.js` sends these transport commands to the group leader (`transportTarget()`, via `roomLeader`) when the selected player is a member and the leader is available. Volume and mute still go to TuneBox's own local amplifier. Playing an item from the library already used the leader's queue.

## TuneBox volume in the "listen along" question

**Cause.** The start-up question ("Music is already playing") showed the volume Music Assistant reports for TuneBox's player. Since the local amplifier setup, that input is fixed at 100, so it showed 100 %. The same value was compared with the saved limit, which is stored in amplifier steps, so "Listen together" could stay disabled.

**Change.**
- `server/multiroom.js` reports TuneBox's own room with the local amplifier's volume and mute.
- It adds `localLimit`: the saved limit on the same natural scale as that volume.
- The server's volume check before a join uses the same scale.
- `src/StartupJoin.jsx` compares with `localLimit`.

Other rooms keep their own Music Assistant levels.

## Back to the group after a room measurement

A room measurement makes TuneBox leave its group and pause, and there was no way back except Rooms.

- The server now remembers the group it left (`offerRejoin`, valid for 2 hours). It is cleared as soon as TuneBox is in a group again.
- Once the measurement is over and you leave Settings, the existing "listen along" question appears once, titled "Back to Rivo?".
- It uses the same checks as at start-up: the room must still be playing, and TuneBox must be within its volume limit.
- Nothing rejoins automatically.

## Volume make-up waits for measurements

The automatic-sound make-up from 3.28.9 no longer moves the amplifier while a room measurement or a sync measurement runs. A sweep needs one fixed level.

## Cursor in the middle of the screen (not changed here)

Read-only checks on the owner's Pi, 9 December 2026:
- The invisible cursor theme is installed (74 files) and reaches cage (`XCURSOR_THEME=tunebox-invisible`).
- libinput lists `vc4-hdmi-0` and `vc4-hdmi-1` with the capabilities `keyboard pointer`, next to the Goodix touchscreen. These are the HDMI-CEC inputs of the unused HDMI ports. Because a pointer device exists, the compositor shows a cursor in the middle, and touch does not move it.

The fix is a udev rule that tells libinput to ignore those two devices:

```
ACTION=="add|change", KERNEL=="event*", ATTRS{name}=="vc4-hdmi*", ENV{LIBINPUT_IGNORE_DEVICE}="1"
```

That is a host change, so it needs a system update. It was offered to the owner as a one-time manual step and for the next approved system update. It is not part of this light update.

Why the CEC devices appear now and not before is not established; a kernel or system update is the likely cause.

## Tests

- `tests/multiroom.test.js`:
  - as a member of Rivo's group, next and pause go to Rivo, and volume stays on TuneBox;
  - the rooms status shows the local amplifier volume and `localLimit`;
  - the rejoin offer exists after a measurement and is cleared once TuneBox is back in the group.
- `tests/browser/startup-join.spec.js`:
  - "Back to Rivo?" appears once after a measurement, with the local volume, and joins only on a tap;
  - a local volume above the natural-scale limit keeps "Listen together" disabled.

## Not covered

- Not tried on the physical panel or with the owner's Rivo.
- Why Music Assistant still refused commands right after the measurement, until the reboot, is not established. The player was running again when it was checked.
- No hardware, gain, EQ, PD or install-flow changes.
