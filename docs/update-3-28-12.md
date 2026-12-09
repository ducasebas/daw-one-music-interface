# GUI 3.28.12 RECOVERY — number-pad unlock, deliberate bars, smoother volume

Candidate `2026.12.09-recovery.11`, cache 115, based on published 3.28.11 (main `d0c098e`). Light path against `tests/fixtures/ota-3.28.3`: no host or manager files change.

## Request

On 9 December 2026, after 3.28.11 was published:

> "Ontgrendel animatie is nog steeds lelijk en haperig"

> "als je in de footer bezig bent komt de header er vanzelf bij. dat moet alleen uit bewuste acties komen. en de pijl naar beneden bij de footer ontbreekt"

> "volume slider mag soepeler gaan, en niet constant dat laad icoontje"

> "bij flippen album en geen andere acties niet automatisch header en footer weergeven. en bij ingeklapte header met aandacht uit meldingen laat het eentje stuiteren vanuit boven. en het mooie faded logo links boven bij ingeklapte stand is weg"

## Unlock

**Cause of the jank.** Typing the PIN opened the docked touch keyboard, which slides up and blurs the whole screen (`backdrop-filter`). On the Pi that blur is repainted every frame. The card also used a large soft shadow and a see-through background, and it overlapped the player bar. With the Unlock button disabled, its text was dark on a dark background.

**Change.**
- `src/UnlockPanel.jsx` is now a phone-style lock. The card has its own 3×4 number pad, so no keyboard slides in and nothing is blurred.
- Left side: the lock, the title, six PIN dots, one status line of fixed height (no layout jumps) and Back to music. Right side: digits, delete and a ✓ key labelled Unlock.
- Digits register on touch-down. A wrong PIN shakes the dots once and clears them.
- On success, the shackle lifts and all dots fill. The card then fades out, and Settings fade in (opacity only).
- Only opacity and transform animate. There is no shadow, no blur, and the card has a solid background with `contain: layout paint`.
- The card ends above the player bar.
- A transparent field over the dots keeps hardware keyboards working. Enter unlocks.
- The PIN rules, the retry wait and recovery are unchanged.

## Bars only on deliberate actions

**Cause.** Since 3.28.8, any touch brought both hidden bars back. That included using the footer and flipping the album. A change in the queue count or control target also showed the menu by itself.

**Change.** A touch still keeps visible bars from hiding while the finger is down. A hidden bar returns only through:
- its own pull;
- a tap or drag at its edge;
- a message (the player bar only, as before).

The automatic show on queue or target change is removed.

## Collapsed menu and player bar

- **Faded mark.** Since 3.28.9 the whole menu bar slides away, which took the faint brand with it. A faint copy (`.m2-brand-ghost`, opacity 0.38) now stays at the brand's place at the top left. It is not interactive.
- **Attention bell.** When the menu is collapsed and a notification needs attention, one bell drops in from the top at the bell's usual place, bounces and rings once. A tap opens the same notification tray (through a `tunebox:open-notifications` event).
- **Hide pull.** While the player bar is shown, a faint down chevron above it slides the bar away. This mirrors the menu bar's up pull.

## Volume slider

**Cause.** Every drag move re-rendered the whole shell, because the request lane set the shown target on each request. The thumb moved in whole-percent jumps, which is about 11 px per step with a 60 % limit. The spinner appeared during every request, including quick steps.

**Change.**
- During a drag, the thumb follows the finger continuously through a CSS variable. React renders only when the whole number changes.
- `src/volume-lane.js` reports the target once per real send, not on every coalesced move.
- The control keeps the value it asked for until the player reports it, or 2.5 s pass, so the slider never springs back.
- The spinner appears only when a change takes longer than 0.7 s.

## Validation

- Unit tests: 776/776.
- `tests/browser/unlock-3-28-11.spec.js` (number pad, wrong PIN, clear of the player bar, no shadow or blur, hardware keyboard and Enter).
- `tests/browser/release-3-28-12.spec.js` (faded mark, attention bell opens the tray, footer use keeps the menu hidden, hide pull, album tap keeps the bar hidden, no spinner on a quick step, fractional thumb position during a drag).
- Updated `tests/browser/release-3-28-8.spec.js` for the deliberate-bars rule. `tests/browser/dsp-readiness.spec.js` no longer closes a keyboard that no longer opens.
- Header, footer, volume and settings specs pass locally.
- This is a simulator; smoothness on the Pi is not yet confirmed by the owner.
