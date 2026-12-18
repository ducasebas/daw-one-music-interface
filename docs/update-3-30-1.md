# GUI 3.30.1 LIKES — owner and guest phones, calmer browsing

Candidate `2026.12.18-likes.3`, cache 131, based on published 3.30.0 (main `a4ca760`). Light path against `tests/fixtures/ota-3.28.3`.

Only application files change: `src/` (MusicShell, LiveLibrary, RemoteSetup, remote-main, new `polish-3-30-1.css`, `remote.css`), `server/index.js`, `server/remote-control.js` and `server/music-likes.js` (none of them host files), locales, release metadata, the static-shell cache, tests and docs. No `deploy/` file, no `deploy/ota` file, no host file and no dependency changes.

## Request

On 18 December 2026 the owner asked for GUI improvement points and answered the proposals one by one: "1 haal weg vooralsnog / 2 ja pas aan / 3 ook / 4 eens, minder knoppen, haal retro ride weg, aanzetbaar in instellingen / 5 eens / 6 eens, en maak dynamisch, bij laden wordt ie meer opaque, en bold bij een ready systeem, maak het mooi en niet knipperend / 7 eens / 8 eens". Before the push they added that the phone remote has no Like and no screen rest ("Remote gaat niet mee met functionaliteit zoals like en sleep screen now"), that those and the settings must be greyed for guests, with a smart way to tell the owner's phone from a guest's, and to look for what else is missing.

## Changes on TuneBox

1. **Discover hidden with Music Assistant.** It showed the same live library as My music. The simulator keeps its Discover page.
2. **Dutch errors in the English library** ("Muziek laden mislukt…", "Actie geweigerd", "Afspeelverzoek bevestigd", the search labels) are now English with Dutch translations.
3. **Library bar for touch:** a large source picker without the tiny "Source" label, and a Favourites toggle with a heart instead of a small checkbox.
4. **Fewer Now Playing buttons:** the Retro ride (Visual effects) button is gone; it is switched in Settings → Display & skins → Now Playing.
5. **Large Previous/Next page buttons** in the library.
6. **Brand without the tab-like underline.** It starts faint and light while TuneBox starts, half while Music Assistant is not connected, and full and bold (accent "TuneBox") once ready, in one slow 1.4 s transition, never a pulse.
7. **Queue:** a larger heading; the playing song has no (disabled) remove button.
8. **Settings overview:** lower 150 px tiles.

## Phone remote: owner and guest phones

- Each paired phone has a role. A phone paired from TuneBox Settings, or one that entered the settings PIN, is an **owner phone**. A phone paired with the Party code or a phone invitation is a **guest**. Phones paired before 3.30.1 stay owners. On TuneBox, Settings → Connections → Phone remote shows Owner/Guest per phone and the owner can switch it (`POST /api/remote/role`, TuneBox only, admin).
- New for owner phones: **Like** (the same add-only Like as the heart, `POST /api/remote/like`), **Rest screen / Wake screen** (`POST /api/remote/display`, like a short button press; music unchanged) and **Keep playing** on/off (`POST /api/remote/keep-playing`).
- Guests keep play, pause, skip, scrub, volume, search and track radio. Like, Rest screen and the TuneBox settings on the More tab (Keep playing, Invite a phone, Screen rest photo) are greyed with a short explanation; the server refuses them as well (`403 owner-only`). Invitations now pair guests.
- The phone re-reads its role when TuneBox changes it.

Still missing on the phone compared with TuneBox (not in this update): Rooms and Play along, the visualizer, browsing the library (only search), queue editing, crossfade and sound settings.

## Validation

- Unit: 828 passed (`npm test`), including new role, Like-state and HTTP owner/guest checks in `tests/remote-control.test.js`.
- Browser: new `tests/browser/release-3-30-1.spec.js` (owner phone likes and rests, guest phone greyed, Discover hidden with MA, brand bold when ready, no effects button, queue, settings tiles); updated `library`, `retro-effects` and `release-3-28-7` specs. Results of the affected browser subset are in the release history.
- Physical touch, a real Like on linked accounts and a real phone on the home Wi-Fi are for the owner to confirm.
