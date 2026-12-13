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

## Larger text, header and player bar; tidy settings topics

Before this was pushed, the owner asked on 13 December 2026: "Maak tekst groter en de header en de footer ook een slag. En de settings banner met onderwerpen is visueel niet helemaal goed."

New `src/scale-3-29-1.css`, imported last, applies one step larger on the wall panel only.

The header and player bar keep their heights (112 px and 178 px), so nothing moves under them.

| Element | Before | After |
|---|---|---|
| Header menu labels | 18 px | 20 px (on one line) |
| Header menu icons | 42 px | 46 px |
| Header name | 25 px | 27 px |
| Header clock | 28 px | 31 px |
| Play button | 104 px | 116 px |
| Other player-bar icons | 36 px | 42 px |
| Player-bar track title | 24 px | 27 px |
| Player-bar artist | — | 22 px |
| Now Playing title | 38 px | 42 px |
| Now Playing artist and album | 23 px | 26 px |
| Now Playing times | 20 px | 22 px |
| My music filters | 18 px | 20 px |
| Card and list titles | 20 px | 22 px |
| Card and list subtitles | 15 px | 18 px |
| Settings text | 21 px | 23 px |
| Settings hints | 18 px | 20 px |
| Settings section titles | 27–28 px | 30 px |

The settings topic strip was the row of topics under a settings heading. Before, long topics such as "Room measurement" wrapped onto two left-aligned lines, a band showed behind the strip, and the selected topic had an underline shadow. Now:
- every topic is a round pill on one line, centred, all the same height;
- there is no band behind the strip;
- the selected topic is accent-coloured;
- the strip scrolls sideways only when the topics do not fit.

The settings heading leaves room for the larger clock, so "Restore defaults" no longer overlaps it.

## Settings without the player bar

The owner asked on 13 December 2026: "Kunnen we de footer laten verdwijnen bij settings pagina om het scrollen te vermijden? Met dezelfde functionaliteit om terug te krijgen zoals bij now playing."

On the wall panel, Settings now opens with the player bar hidden:
- the page takes the bar's 178 px, so most pages fit without scrolling and Save sits at the bottom edge;
- the same round pull at the bottom centre (a tap or an upward drag) brings the bar back, and the down pull hides it again;
- like on Now Playing, a returned bar slides away again after the Display idle time (10 s by default; with Never it stays until hidden by hand).

The pull on Settings is a small 200 × 40 px target, so it never covers the Save row. Next to it, a small **Now Playing** button (the same "Open Now Playing" action as the hidden bar) keeps Now Playing one tap away. Leaving Settings shows the bar again, and the hidden bar is also hidden from assistive technology.

The first CI run caught that returning to Now Playing kept the bar hidden; that is fixed, and tests that measured the 42 px header icons or used Settings as "a page outside Now Playing" were updated to the new behaviour.

## Validation

- New `tests/browser/release-3-29-1.spec.js`:
  - the note offers Play along;
  - the dialog sends exactly one confirmed `join` to the Rivo, and the note disappears;
  - a loud TuneBox cannot join until its volume is lowered;
  - an incompatible room shows no Play along.
- Screenshots before and after (Now Playing, My music, Audio & DSP, Display & skins, Device) were checked at 1280 × 800.
- The full Chromium browser suite, the offline production suite and the unit tests: see the commit report.
- Simulator only. Playing along on the owner's Rivo is not yet confirmed on the Pi.
