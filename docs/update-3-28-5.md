# GUI 3.28.5 RECOVERY — calm footer volume, Keep playing out of the footer

Candidate `2026.12.07-recovery.4`, cache 108, based on published 3.28.4 (main `1a0222c`). Requested by the owner on 7 December 2026. The request asked for a cleaner footer, mainly the volume part: the slider visible only while adjusting the volume, larger buttons that are clearly volume buttons (an icon with a plus and a minus), a pop-up at the top centre with a warning above a threshold, respecting the chosen skin, and a sensible time on screen. It also mentioned track radio seeming to start after choosing a new song while its icon stayed off. Light path against installed 3.28.3 (`tests/fixtures/ota-3.28.3`): no host or manager files change.

## Footer volume (wall panel)

`src/TouchVolume.jsx` (`popup` mode), `src/volume-popup.css`, `src/Icon.jsx` (`volume-down`, `volume-up`).

**The footer**
- The footer shows only two large buttons, 104 × 84 px, without a percentage (owner, 7 December 2026: "Percentage weg"). Each button carries a speaker icon with − or +. The pop-up shows no percentage either ("mag ook uit de pop-up"): the slider position is the feedback.
- The slider is gone from the footer, also on Now Playing. The full and compact footer now use the same volume group, so it no longer changes size between pages.

**When the pop-up appears**
- Pressing − or + shows the volume pop-up at the top centre of the screen.

**What the pop-up contains**
- A speaker icon, a **Mute / Unmute** button and the slider. No percentage.
- One line for the situation at hand:
  - "Loud: above {level}%" above the safe level (*Slide volume freely up to*, default 60 %), with a warm warning tint;
  - "Above {level}% only step by step with +" when a drag stops at the safe level;
  - "Maximum {level}% reached";
  - "Player · limit {level}%" when the player reports more than the control limit;
  - "Muted".

**How long it stays**
- It stays while a finger is on − or + or on the slider.
- It closes by itself after the last touch. The default is 2.5 s; Settings → Playback → *Volume slider stays visible* offers 1.5 / 2.5 / 4 / 6 s.
- A tap anywhere outside closes it at once.
- It also closes when you change page.

**Skin**
- Panel colour, text, accent, border width and radius come from the skin.
- The frame uses the shared popup tokens (`--sheet-radius`, `--sheet-line`).
- No backdrop blur, to keep the GPU load low.
- Fades and slides in only with Animations on.

**Safety is unchanged**
- Steps stay 1 %, and holding a button keeps stepping.
- Holding − and + together mutes (two fingers).
- Dragging stops at the safe level, and above it the volume only goes up step by step.
- A tap beside the thumb moves one step, never to that spot.
- Volume to unmute and the soft mute fade are unchanged.

**What changes for mute**
- The percentage in the footer was also the one-finger mute fallback. Without it, mute is the Mute button in the pop-up (press − or + first, so the volume moves one step).
- The two-finger mute is unchanged.
- While the amplifier level is unknown, the volume buttons are disabled. In that case a direct mute button appears in the footer, so local mute stays one tap away.

**Scope**
- Other panels (not `wall-16-10`) keep the earlier footer exactly.
- The footer FLIP list no longer includes the slider or the Keep playing button.

## Keep playing and the "silent" track radio

**Diagnosis (from code; not observed on the device).**
- *Keep playing* (Music Assistant's "Don't stop the music", the ∞ button) is on by default (`shared/settings.js`).
- When you play a single song from search, the queue holds just that song. With Keep playing on, Music Assistant tops up the queue with similar songs right away.
- So it looks like track radio, but it is a different function: the track-radio icon (`SongRadio`) correctly stays off. The ∞ button in the footer was lit.

**Change.**
- The ∞ button left the footer.
- Keep playing is set in Settings → Playback (*Keep the music playing*, which was already there, with the Music Assistant check).
- When Keep playing adds songs, Now Playing shows a quiet chip for 4 s: "∞ Keep playing · +N similar songs". The Queue page keeps its "+N added by keep playing" note.
- Default unchanged (on); the owner can switch it off in Settings → Playback.

## Saved for this update: turning on the real audio measurement (PCM)

The owner's question of 7 December, for reference.

**What it takes**
- The measurement is suspended unless `/etc/daw-one.env` contains `DAW_PCM_ANALYSIS=on`.
- The reader must be installed (`sudo bash /opt/daw-one/deploy/install-audio-analysis.sh --detect --enable-export`).
- In Settings → Audio, turn on *Real audio measurement*; choose Light bars.

**Turning it on is the owner's own decision**
- Do it while present, and stop at the first undervoltage or reset sign.
- Nothing in this update changes the suspension.

## Validation

See `docs/update-3-28-5-validation.md`.
