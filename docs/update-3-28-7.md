# GUI 3.28.7 RECOVERY — crossfade, Visual effects, footer info, settings sub-pages

Candidate `2026.12.07-recovery.6`, cache 110, based on published 3.28.6 (main `7ba851a`). Light path against installed 3.28.3 (`tests/fixtures/ota-3.28.3`): no host or manager files change.

## Request and diagnosis

On 7 December 2026 the owner asked "Is crossfader mogelijk?". Settings → Playback has offered crossfade since 3.16.2, but the owner had never seen it. The owner's Music Assistant runs in Docker, so it is presumably the current stable release; the exact version has not been read from the device.

- Before 3.28.7, TuneBox only read `config/players/get` for this player. It recognised two layouts there: the old `crossfade` switch and `smart_fades_mode`, each with `crossfade_duration`. If neither was found, the option was hidden without a word.
- The current Music Assistant source (the `stable` branch, read on 7 December 2026) has no crossfade in the player settings. Crossfade is a global queue setting instead, under `config/core` with domain `player_queues`:
  - `crossfade_enabled` (boolean);
  - `crossfade_mode` (standard or smart; smart is the default when available);
  - `crossfade_duration` (whole seconds, range 1–15, default 8, used only by the standard mode).
- Music Assistant marks `smart_fades_mode` as legacy and migrates it. A per-queue override of the type exists (`config/player_queues`), but changing it restarts the queue, so TuneBox does not use it.
- The enum strings `standard_crossfade` and `smart_crossfade` are read from the options Music Assistant reports. TuneBox never assumes them.

## Change

`shared/crossfade.js`, `server/index.js` (calls `config/core/get` and `config/core/save` directly through the existing transport; `server/ma-transport.js` is a host file and stays unchanged to keep the light path), `src/CrossfadeSetting.jsx`.

**Which settings TuneBox reads and writes**
- TuneBox first reads the player settings, so older Music Assistant versions keep working unchanged.
- If those report no crossfade, it reads the global queue settings and offers those.
- Saving writes only the crossfade keys, through the same route the value was read from: `config/players/save` or `config/core/save`.

**What Playback shows**
- **Crossfade between songs** (on/off). The checkbox changes only once Music Assistant confirms the change.
- **Crossfade type**: Standard or Smart. Only the types Music Assistant reports as available are offered; a disabled smart type is left out.
- **Length**: a slider with Music Assistant's own range, shown only for Standard. With Smart, Music Assistant chooses the length per transition, and Playback says so.
- A line saying that the setting is stored in Music Assistant and applies to all its players, also in other rooms, and takes effect from the next song.
- If Music Assistant is connected but reports no crossfade at all, Playback now shows a short reason instead of hiding the option. Without a Music Assistant connection the option stays hidden, as before.

**Unchanged**
- Turning crossfade on with Standard starts from TuneBox's 1.2 s default, which becomes 1 s because this version accepts whole seconds.
- Nothing is changed in Music Assistant without a tap in Playback.

## More requests from the same day (owner, 7 December 2026)

The owner asked for these while testing 3.28.6.

### Footer and menu bar: tap and drag

`src/edge-drag.js`, `src/MusicShell.jsx`.

The owner reported: "Onderaan tikken brengt de footer niet terug, alleen op de pijl. Maak het ook sleepbaar boven en onder."

- **Cause:** on the touch panel a finger moves a few pixels during a tap, which cancels a click. Only the small arrow worked reliably.
- **Fix:** the gesture is now handled from the first touch:
  - a touch that moves less than 14 px is a tap;
  - a longer movement drags the bar along with the finger;
  - past 44 px the drag shows or hides the bar;
  - a shorter drag springs back.
- **Footer:**
  - tap or swipe up in the bottom area to bring it back;
  - drag it down by an empty spot (not a button or the volume control) to hide it.
- **Menu bar:**
  - drag down from the top edge or by its pull to show it;
  - drag it up by its pull or an empty spot to hide it.
- The bar follows the finger only while it is down; the stylesheet's own slide finishes the movement.

### Shadows

`src/polish-3-28-7.css`.

- "Ik zie nog geen schaduw onder progress": the seek thumb and the bar now have a soft drop shadow.
- "Schaduw van het album draait niet mee als je erop tikt": the shadow sat on the fixed frame of the cover. It now belongs to each face of the cover, so it turns with the cover when it flips.

### Track radio pop-up

The owner reported: "start radio pop-up animatie is niet mooi en hapering". There were two causes:

- **The pop animation broke the centring.** Centred pop-ups are placed with `translate(-50%,-50%)`, and the pop animation replaced that transform. Each pop-up started off-centre and snapped into place at the end. This affected the track radio, share, playback recovery and Bluetooth help pop-ups. They now keep their centring during the whole animation.
- **The footer shifted while the pop-up opened.** The footer radio button briefly showed its "Radio" label while the request was pending, which moved the footer buttons. The label now appears only once radio is actually on.

### "i" button in the footer

`src/FooterInfo.jsx`.

A read-only sheet titled "Afspeelinformatie" shows:

- the source;
- the source quality (codec, sample rate, bit depth; for Bluetooth the codec and bitrate);
- the output format from the existing diagnostics;
- with Music Assistant: track radio, Keep playing (∞) and crossfade;
- automatic sound (DSP);
- volume with the safe level;
- genre;
- queue length and the next song;
- the audio measurement state;
- the software version.

Shuffle is not shown, because true shuffle has not been built (`docs/true-shuffle-proposal.md`).

### Transparent volume pop-up

- Settings → Playback → *Transparent volume pop-up*, default on.
- The pop-up surface becomes see-through in the skin's colour, with a light blur.
- On the Pi 3 profile the blur is left out, because it is too costly there.

### Settings: drawer and sub-pages

`src/SettingsHub.jsx`.

The owner asked: "settings tabs te klein, komt door de onderwerpen links, haal die weg maar uitklapbaar zelfde stijl als header en footer", and for "meerdere sub-pagina's zodat er minder gescrold hoeft te worden, denk aan de animaties".

- **Category drawer:** the category column is gone from the page. It is now a drawer behind a round pull, in the header and footer pull style, at the top left. The drawer slides in over the page and closes when you choose a category or tap outside.
- **Wider tabs:** the topic tabs (for example Display · Appearance · Presence) use the full width and are larger.
- **Sub-pages:** each topic is its own sub-page instead of all topics of a tile on one long page. A sub-page slides in from the side its tab is on. With animations off or reduced motion it appears without movement.

### Visual effects (Now Playing)

`shared/visual-effects.js`, `src/VisualEffects.jsx`.

**Turning it on**
- A new button with a star next to video and visualizer, or Settings → Display → *Visual effects op Nu spelen* (default off).

**Style**
- The style is chosen from the genres Music Assistant reports for the song:

  | Style | Genres |
  | --- | --- |
  | Club pulse | house, techno, EDM |
  | Stage fire | rock, metal |
  | Bass bounce | hip-hop, R&B |
  | Smoky lounge | jazz, soul |
  | Aurora | classical, ambient, and anything unknown |
  | Tropical | latin, reggae |
  | Pop confetti | pop, disco |

**Beats**
- Beats come from the real PCM analysis: an onset on the bass energy against its running average, at least 340 ms apart. That also gives a tempo, shown as "· 124 BPM".

**What the show contains**
- a breathing core glow;
- waves for the calm styles;
- stage beams;
- rings and sparks on each beat;
- a soft wash of light.
- Flashes are capped low and come at most about three per second; there is no strobe.

**Load**
- One canvas, at most 30 frames per second (20 on the Pi 3 profile), at pixel ratio 1.
- It stops completely while paused or muted, in screen rest, while the display sleeps, when the page is hidden, offline, and during an update install.

**Without a PCM measurement**
- The measurement on the owner's Pi is suspended (`DAW_PCM_ANALYSIS`), so this is what the owner will see there for now.
- A calm, unsynchronised animation runs, and the label says "beats vragen de audiometing". Nothing pretends to follow the music.
- The PCM enable steps are in `docs/update-3-28-5.md`.

## Tests

- `tests/crossfade.test.js`:
  - the global layout with its types, clamping to 1–15 s and on/off values;
  - rejection of `global` and unknown types;
  - an unavailable smart type is not offered;
  - old layouts reject a type.
- `tests/visual-effects.test.js`: genre to style; a 120 BPM kick is found on each hit and gives the tempo; steady sound, silence and missing measurements give no beats; band energy.
- New `tests/browser/release-3-28-7.spec.js`: footer information; Visual effects with mocked PCM beats (BPM, painted canvas, off again); fallback without PCM; volume pop-up glass on and off; settings drawer and sub-pages; centred pop-ups keep their centre while opening.
- `tests/browser/footer-autohide.spec.js`: a slightly moving tap and a swipe up restore the bar; a drag down hides it; a short drag changes nothing; the menu bar is dragged down from the top and up by its pull.
- New `tests/browser/crossfade.spec.js`:
  - global offer with the all-players note;
  - Smart hides the slider, Standard shows it with max 15;
  - turning it off;
  - the reason when Music Assistant reports no crossfade;
  - hidden without a connection.

## Not covered

- Visual effects with real beats needs the PCM measurement, which is suspended on the owner's Pi. The effect of the light show on the Pi's load has not been measured on the device.
- Not confirmed against the owner's own Music Assistant. That `config/core/save` accepts only the crossfade keys, and the actual effect on playback, are still to be checked on the device.
- No hardware, gain, PD or install-flow changes.
