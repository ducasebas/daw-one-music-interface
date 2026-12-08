# GUI 3.28.8 RECOVERY — docked keyboard, bars stay while touching, phone remote in the TuneBox style

Candidate `2026.12.08-recovery.7`, cache 111, based on published 3.28.7 (main `5dc8b80`). Light path against installed 3.28.3 (`tests/fixtures/ota-3.28.3`): no host or manager files change. `server/index.js` and `server/remote-control.js` are not host files.

## Request

On 8 December 2026 the owner asked:

> "Toetsenbord overhaul, maak hem ergonomischer, betere feedback, en moet veel soepeler lopen en strakker voelen. Ook niet zo'n pop-up als nu maar gewoon een virtueel toetsenborden wat omhoog geanimeerd komt en alles behalve het invulveld blurred. Maak de remote app ook beter zoals de stijl van de box zelf. Alles wat er veranderd is sinds het bouwen van de remote integreren. Denk wel logisch na over wat nodig is in de remote qua functionaliteit. Footer en header in beeld houden als er input touch is."

## Touch keyboard

`src/TouchKeyboard.jsx` (rewritten), new `src/keyboard.css`, `src/Icon.jsx` (shift and edit icons).

**Layout**
- No pop-up card any more. The keys sit in a full-width panel docked to the bottom edge, with rounded top corners and a handle.
- Everything except the field and the keys is blurred and dimmed. Pi 3 mode leaves out the blur and only dims.
- The field sits directly above the keys, with an accent border and an icon: search, lock for passwords, or a pencil. A clear (×) button appears when there is text.
- Search shows recent searches and suggestions in two columns between the field and the keys.
- Rows: numbers / qwertyuiop / asdfghjkl (indented) / Shift z–m Backspace / symbols, comma, Space, full stop, Done. Keys are about 116 × 62 px on the 1280 × 800 panel, with 26 px characters. Number fields keep the 3 × 4 pad.
- The panel slides up in about 0.22 s and down in 0.2 s. The blur fades in and out. With animations off or reduced motion it appears at once.

**Feedback and feel**
- A key types on touch-down, not on release, so fast typing no longer loses letters to a moving finger.
- While the finger is down the key dips and turns accent-coloured, and a bubble with the character shows above it.
- Holding Backspace repeats after 0.42 s, every 65 ms.
- Shift gives one capital letter. A double tap within 0.32 s locks capitals until Shift is tapped again.
- The caret stays where it was after each key.
- The keys are memoised, so typing re-renders only the field.

**Closing**
- Done commits the text and closes.
- A tap on the blurred area, Escape or a downward drag of the panel (more than 60 px) close without committing, as Cancel did before.
- During the close animation the keyboard is no longer modal and is inert, so the next field can be used at once.

## Header and footer stay while touching

`src/MusicShell.jsx`.

- On Now Playing on the wall panel, any touch brings back a hidden header and footer together and stops both idle timers.
- While a finger is on the screen neither bar hides, even if something else restarts a timer (a notice, a new song).
- The idle times (header 6 s, footer as set in Settings → Display) start again when the last finger lifts. The lift is heard on the whole window, so a finger that ends outside the shell cannot keep the bars stuck.
- Touches on the pulls keep their own tap and drag gestures.

## Phone remote

`src/remote-main.jsx`, `src/remote.css`, `server/remote-control.js`, `server/index.js`.

The remote was built in 3.10–3.16. Since then the wall gained scrubbing, a queue view, track radio, Keep playing, the footer "i" and skin colours. The phone now follows the box style and gets the parts that make sense on a phone.

**Layout**
- Four tabs at the bottom: Now Playing, Queue (with a badge for waiting songs), Search and More. The chosen tab survives a reload in the same browser tab.
- A top bar with TUNEBOX, the pairing status and an "i" for playback information.
- Now Playing: artwork with shadow, title, artist, album, source quality, a seek bar, transport, a volume card and the track radio chip. Below it is "Up next" with a "Show queue" button. Sized so everything fits above the tab bar on an iPhone 13.
- Volume −/+ repeat while held (every 140 ms after 0.42 s). The server still limits each step and the volume limit.
- Sheets (playback information, track radio choice, unpair, phone name) slide up from the bottom over a dimmed backdrop. A tap on the backdrop or Escape closes them.
- More: phone name, invite a phone, rest-screen photo, unpair.

**What the phone can and cannot do**
- **Scrub**: only when TuneBox allows it: the source reports seeking, the song has a length, "Allow seeking" is on in Settings → Playback and the source is not Bluetooth. Otherwise the bar only shows the position. The server checks this again (`remoteEvent` seek branch), clamps the position to the song, and checks the Spotify session as for the other Spotify controls.
- **Queue**: shows up to 12 waiting songs (title, artist, artwork), read-only. Reordering and removing stay on the wall.
- **Track radio**: "Start track radio" from the song playing now, via the new `POST /api/remote/radio` (paired phones only, body exactly `{confirmReplace:boolean}`). The server takes the song itself, never from the phone. It is offered only with a connected Music Assistant, not for Bluetooth or Spotify. With songs waiting, the phone first asks "Replace and start track radio", just as on TuneBox. "Radio" shows as on only when Music Assistant reports it.
- **Playback information**: source, source quality, player, track radio, Keep playing, volume and limit, genre, queue and software, read-only.
- **Keep playing** and crossfade stay settings on TuneBox, behind the PIN. The phone only shows Keep playing as status.

## Tests

- `tests/remote-control.test.js`:
  - seek allowed and clamped; rejected when scrubbing is off, without the capability, on Bluetooth, or with a bad body;
  - queue, upcoming, genre, radio availability (not for Bluetooth or offline) and Keep playing in the view;
  - HTTP: the phone port accepts `/api/remote/radio` only from paired phones with a strict body, and refuses it without Music Assistant.
- New `tests/browser/release-3-28-8.spec.js`:
  - keyboard docked at the bottom with blur, finger-sized keys, typing on touch-down with a preview, one-shot Shift, hold-to-delete, Done commits;
  - double tap locks capitals; a tap on the blurred area closes;
  - header and footer stay while a finger is held for 7.5 s, hide after the lift, and come back on the next touch;
  - remote: tabs, seek on release, track radio with the queue question, the information sheet, the queue tab and its badge, the tab kept after a reload.
- Updated for the tab layout: `lively.spec.js` (search in the Search tab), `remote-share.spec.js` (invite in More). `flow.spec.js` still sees the phone-name sheet open by itself on first use.

## Not covered

- Not tried on the physical panel or a real phone. Typing feel, blur load on the Pi 4 and the slide animations are judged only in the simulator.
- Track radio from the phone has not been tried against the owner's Music Assistant.
- No hardware, gain, PD or install-flow changes.
