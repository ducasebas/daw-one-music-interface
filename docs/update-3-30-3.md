# GUI 3.30.3 · LIKES

Candidate `2026.12.27-likes.5`, cache 133, based on published 3.30.2 (main `979aefd`). Light path. Approved on 27 December 2026 (see the release history).

After 3.30.2 the owner asked to put the screen to sleep from the phone remote, not only to the rest screen. Unliking from the remote did not work, and at low volume TuneBox sometimes crackled.

## Screen off from the phone

- Owner phones get **Screen off** next to **Rest screen**. `POST /api/remote/display` accepts `off` besides `rest` and `wake`. It rests the screen and holds the existing screen-preservation state (`screenOff`, the same backlight-off path through `/run/daw-one-display/activity.json`) until the display is awake again. A touch on TuneBox or **Wake screen** on the phone ends it. Music is unchanged.
- The phone view carries `display.off`. While the screen is off the phone says so and offers **Wake screen**. Guest phones see the button greyed, and the server refuses it with `owner-only`.

## Not changed

- **Unlike.** Like stays add-only, on TuneBox and on the phone, as in 3.30.0. The companion Music Assistant extension offers only `music_synergy/like_current`. Unliking needs a matching command there; it is not part of this repository.
- **Crackle at low volume.** Owner, 27 December 2026: it happens with every source, as ticks, it goes away a few steps louder, and the visualizer makes no difference. No software cause was found in the volume path: the amplifier's digital volume with no boost above 0 dB, −9 dB channel gains, cuts-only EQ, and a make-up that only changes between songs. The pattern fits a constant-level disturbance that louder music masks (amplifier, power or I2C activity). This is a hypothesis, not a finding. The sensor and power readers are host files and stay unchanged. No hardware experiment was made.

No `deploy/` or host files change. The light-path fixture stays `tests/fixtures/ota-3.28.3`.

## Validation

- `npm test`: all pass (see the PR checks).
- Browser: `release-3-30-1` (owner presses Rest screen and Screen off; guest sees both greyed) and `release-3-30-2`.
- `tests/remote-control.test.js`: `off` sets `display.off` and `wake` clears it; guests get 403; extra fields 409.
