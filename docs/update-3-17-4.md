# GUI 3.17.4 · PRESS: scope

Release `2026.11.28-press.1`, service-worker cache 77, on top of GUI 3.17.3 (SAFE TOOLS, `b6e050e`). The owner asked on 28 November 2026 for "Visuele feedback update alle knoppen". Publishing needs the owner's separate approval (see `AGENTS.md`).

## Problem

Press feedback was set per area with CSS `:active` (a 3–4 % shrink in the music view, some border colours elsewhere). Settings, sheets and dialogs had none. On the touchscreen a quick tap lasts only tens of milliseconds, so `:active` was often not visible at all.

## Change

| Part | Change |
|---|---|
| One shared feedback | `src/press-feedback.js` marks the pressed control with `data-pressed`. That covers buttons, links, tabs, switches, menu items, options and `summary`, on the wall interface and the phone remote. |
| Always visible | The mark stays for at least 160 ms, so a quick tap shows too. A long press clears as soon as it is released. |
| No false lights | A finger that moves more than 10 px (scrolling a list, dragging a widget) cancels it, as does a pointer cancel or the window losing focus. Disabled controls and areas marked `data-no-press` get none. Only the primary button or touch counts. |
| Look | `src/press-feedback.css`: 5 % smaller and an 18 % tint in the control's own text colour. That shows on gold, dark and transparent buttons alike. It follows the button's rounded shape and does not change the layout. With reduced motion only the tint remains. |
| Old rules | The separate shrink rules (music view, widgets, queue choice, remote) are removed so nothing shrinks twice. The existing colour hints stay. |

Frontend only: no host, updater, audio or power change, and no maintenance step.

## Validation (local)

- `tests/press-feedback.test.js`:
  - a quick tap stays visible for 160 ms;
  - a long press clears at once;
  - a move or cancel clears it;
  - disabled, opted-out and right-button presses get no feedback;
  - both entry points install it;
  - no old shrink rules remain.
- `tests/browser/press-feedback.spec.js`, on the wall display (1280×800):
  - pressing "Next track" gives scale 0.95 and the tint;
  - the mark is still shown just after release and then clears;
  - moving 40 px cancels it.
- A screenshot in the simulator: "Next track" and "Mute" visibly tinted and slightly smaller.

Not observed on the Pi: how it feels on the real touchscreen.

Full local run on the committed candidate:
- Chromium: 283 tests pass;
- production/offline: 16 cases pass;
- JavaScript: 556 tests pass;
- Python: 139 tests pass.

Against the published 3.17.3 archive the installed planner gives `none`: no system or updater maintenance.
