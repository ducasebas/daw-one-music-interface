# GUI 3.28.4 RECOVERY — simpler Spotify phone setup

Candidate `2026.12.07-recovery.3`, cache 107, based on published 3.28.3 (main `8b24780`). Requested by the owner on 7 December 2026 ("Maak de telefoonpagina eenvoudiger").

## Change

The QR phone page (`public/spotify-setup.*`) is now three short steps, one per screen, with a progress bar:

1. **Your Spotify key**: a button to Spotify's page, a paste field and, where the browser allows it, a Paste button.
2. **Spotify's download**: a button to the official download and one large file picker that shows the chosen name.
3. **Install**: one clearly labelled button ("Install Spotify on TuneBox"). The speaker name (default TuneBox) is folded away.

A finish screen says what to do next: open Spotify, tap the speaker icon, choose TuneBox. It also says that the volume starts at zero. The page follows the phone's language (Dutch or English).

Unchanged:
- the setup API calls and their order (`configure` → `upload` → `install`), with `confirmed: true`;
- the 15-minute single-use link;
- the key is cleared from the page after saving;
- all server-side archive checks;
- no host or manager files change (light path).

## Not possible with this approach

Spotify's official Soloist route needs a personal key and an owner-downloaded archive that expires after 90 days. A pure "scan QR, log in with Spotify" setup is not offered for this. The alternative, an open-source Spotify Connect receiver that appears in the Spotify app without a key, is a separate decision. It needs a system update and is not part of this candidate.

## Validation

- `tests/browser/spotify-phone-setup.spec.js`: a Dutch phone walks through all steps with the same calls, and the expired-link and already-installed states are covered.
- `standalone-sources.spec.js` still passes.
- `npm test` passes.
- Not tried with a real Spotify account or on the Pi.
