# GUI 3.23.0 · RADIO

Release `2026.12.02-radio.5`, service-worker cache 93. Builds on [3.22.0](update-3-22-0.md). Requested by the owner on 2 December 2026.

## Settings after a reboot

The owner asked which settings must come back after a reboot, in case a user changed something. Decisions:
- **EQ.** Persistent: never reset.
- **Amplifier level.** The last level the user chose comes back, unless it is mute. TuneBox 3.21.2 and later already does this: 15 s after every start, the amplifier guard restores the remembered level when the gains sit at −110 dB without a pause. It never stores a silent level and never goes above 0 dB.
- **The −9 dB.** The owner agreed it does not matter: it was headroom for an earlier EQ boost. The owner reports the supply as stable now.

## Screen timers after a cold boot

**Observed.** Right after a start, TuneBox sometimes went straight to screen rest or screen off. The rest timer counted from the moment the server started, not from when the screen was ready.

**Change.**
- **The hold.** After a cold boot of the Raspberry Pi (uptime below ten minutes when the server starts), `runtime.restHoldUntil` keeps the screen awake for at least 15 minutes without input.
- **The timers.** Screen rest (`shared/runtime.js`), screen off (`screenOffDue` in `server/index.js`) and presence absence (`server/presence.js`) count idle time from the end of the hold.
- **Unchanged.** An app restart later in the same boot, the simulator and CI keep the normal timers, because the hold applies only on a Raspberry Pi.

## Songs added to the queue

When keep playing or track radio adds songs, they slide into the queue from the right with a short accent glow. A note above the list says, for example, "+2 added by track radio" and fades after 4 s, and the Queue count pops. A replaced queue, with nothing in common with the old one, is not shown as an addition. Reduced motion and the Animations switch turn the motion off.

There are no `deploy/` changes, so the update takes the light path.

## Validation

- Unit test: no screen rest during the hold, the timer counting from its end, and no change without a hold. 605 unit tests pass.
- Browser test (`release-3-20.spec.js`):
  - added songs are marked, with the note and the badge bump;
  - the marks clear;
  - a replaced queue is not marked.
- The browser run with `display-wake.spec.js` and `smooth-3-16-3.spec.js` passes, 18 tests.
