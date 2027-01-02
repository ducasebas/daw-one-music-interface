# Release and approval history

Moved verbatim from `AGENTS.md` on 19 November 2026 so agents do not reload it every turn. Newest first. These records document past scope and approvals; none of them authorizes a later update. Standing rules live in `AGENTS.md`.

## GUI 3.30.12 LIKES — approved (light update)

Candidate `2027.01.02-likes.14`, cache 142, based on published 3.30.11 (main `70c6133`). Light update (no host files). Smoother keyboard and unlock (smooth profile without live blurs, local typing), the heart in the row under the seek bar, Play along and the start-up question as pop-ups. Asked "Mag ik 3.30.12 (soepeler typen, hartje, Meespelen-pop-up) pushen, mergen en publiceren?", the owner chose "Ja, alles zodra groen" on 2 January 2027. Scope: `docs/update-3-30-12.md`.

## GUI 3.30.11 LIKES — published (system update)

Candidate `2026.12.31-likes.13`, cache 141, based on published 3.30.10 (main `5011067`). Deliberate system update (`deploy/manager/output-volume.mjs`, `deploy/manager/root-adapter.mjs`): the low-volume analog/digital split after the owner's listening test of 31 December 2026. Asked "Mag ik 3.30.11 (geen tikjes bij laag volume) als systeemupdate pushen, mergen en publiceren zodra alles groen is?", the owner chose "Ja, alles zodra groen" on 31 December 2026. [Scope](update-3-30-11.md).

Published 31 December 2026: PR #96, main `70c6133`, Verify 52986118876, Publish 52987031795. The owner confirmed afterwards that the ticks and crackle are gone.

## GUI 3.30.10 LIKES — published (system update)

Candidate `2026.12.31-likes.12`, cache 140, based on main `86d18d6` (first built as 3.30.9 on `3ba29e5`; renumbered because the tick check took 3.30.9). Deliberate system update (`deploy/manager/dsp.mjs`, `deploy/manager/root-adapter.mjs`, `deploy/power/pd_request.py`) after the 31 December 2026 outage and the owner's "dit mag nooit meer gebeuren en afsluiten/rebooten moet altijd werken". Asked "Mag ik 3.30.9 als systeemupdate mergen en publiceren zodra alles groen is?" with the system-maintenance risk on the card, the owner chose "Ja, publiceer zodra groen" on 31 December 2026. PR #93, merged as main `5011067`; published 31 December 2026 (Verify `52973094491`, Publish `52974671808`). [Scope](update-3-30-10.md).

## GUI 3.30.10 LIKES — earlier light-path approval (built as 3.30.9), superseded

Candidate `2026.12.31-likes.11`, cache 139, based on published 3.30.8 (main `3ba29e5`). Light path. Hotfix after the owner's 31 December 2026 reports that TuneBox no longer connected to Music Assistant and could not be powered off ("Exit standby before changing DSP"). Restart and power off continue past a failed preparation, the Music Assistant failure cause is shown and logged, a missing own player is reconnected once, retry at most 10 s, Resume locally during an outage. Asked "Mag ik 3.30.9 pushen, mergen en publiceren zodra alles groen is?", the owner chose "Ja, alles zodra groen" on 31 December 2026. [Scope](update-3-30-10.md). Later the same day the scope grew into a deliberate system update (manager and PD worker); that version needs a new approval and was not merged under this one.

## GUI 3.30.9 LIKES — approved

Candidate `2026.12.31-likes.11`, cache 139, based on main `3ba29e5` (3.30.8). Light path. A built-in, read-only tick check: Settings → Sound → Find ticks (and More or Now Playing on owner phones) measures the sound output, amplifier commands, CPU speed, power flags, supply voltage and Wi-Fi while the owner taps at each tick, then reports what coincided. On 31 December 2026 the owner asked: "fix dit helemaal voor mij, niet zo veel stappen, doe het automatisch". Built as "3.30.6" in a parallel session; asked "Zal ik 3.30.6 pushen en, als alle CI-checks groen zijn, mergen en publiceren?", the owner answered "Ja, push maar en publiceer zodra groen" on 31 December 2026. Meanwhile 3.30.6–3.30.8 had been published from another session, so the same content was renumbered 3.30.9 and merged onto main. This approves push, merge and signed preview publication once CI passes. No live hardware experiments. On 30 December 2026 the owner also reported 3.30.5 working ("Ja lijkt allemaal te werken"). PR #94, main `53f1c65`: main Verify `52965397947` failed one offline test (idle preloading fetched Settings at start), so publication was skipped; a fix within scope (no idle preloading in the first 10 s) follows. [Scope](update-3-30-9.md) · [Validation](update-3-30-9-validation.md).

## GUI 3.30.8 LIKES — published

Published 30 December 2026: PR #92, main `3ba29e5`, Verify 52810526598, Publish 52811631687.


Candidate `2026.12.30-likes.10`, cache 138, based on published 3.30.7 (main `c66379d`). Light path. The owner asked whether the number in the volume knob was aligned and styled ("is het getal in het midden van het rondje wel uitgelijnd en gestijld?"): it sat 8 px right of centre (an inherited 10 px left margin) and the safe-level mark showed through the knob. Asked "Mag ik 3.30.8 pushen, mergen en publiceren zodra de CI groen is?", the owner chose "Ja, alles zodra groen" on 30 December 2026. This approves push, merge and signed preview publication once CI passes. [Scope](update-3-30-8.md).

## GUI 3.30.7 LIKES — published

Candidate `2026.12.30-likes.9`, cache 137, based on published 3.30.6 (main `417fb0e`). Light path. A livelier volume slider, a clearer player bar, the last missing transitions, and less scrolling and one alignment on every screen, after the owner's "We gaan de gui nu echt afmaken" on 30 December 2026. Asked how it stood, the owner answered "daarna pushen" on 30 December 2026 (push once the browser tests pass); asked whether it may also be merged, which publishes it automatically, the owner answered "zeker". This approves push, merge and signed preview publication once CI passes. No live hardware experiments. [Scope](update-3-30-7.md). PR #91, main `c66379d`; published 30 December 2026 (Verify `52788980164`, Publish `52790060561`). One CI fix within scope: the offline Settings overview kept its layout. Installation not yet confirmed.

## GUI 3.30.6 LIKES — published

Candidate `2026.12.29-likes.8`, cache 136, based on published 3.30.5 (main `e87e92e`). Light path. Queue drag fix: a lifted row holds the page still on iPhone, and songs Music Assistant already buffers show no grip. Asked "Mag ik 3.30.6 pushen, en ook mergen en publiceren zodra de CI groen is?", the owner chose "Ja, alles zodra groen" on 30 December 2026. This approves push, merge and signed preview publication once CI passes. [Scope](update-3-30-6.md). PR #90, main `417fb0e`; published 30 December 2026 (Verify `52728097341`, Publish `52729051033`). Installation not yet confirmed.

## GUI 3.30.5 LIKES — published

Candidate `2026.12.29-likes.7`, cache 135, based on published 3.30.4 (main `dc1f3f8`). Light path. Queue reordering by holding a three-line grip or a row and dragging (Music Assistant `move_item` with any shift), Undo after removing or moving, the time left in the queue; the volume slider follows the finger exactly; larger and better aligned text; page entrances that wait for the first painted frame; idle preloading of Settings code and queue covers (never during an install, rest or low power). Asked "Welke wil je erbij, en mag ik daarna 3.30.5 klaarzetten en pushen?", the owner answered "Ja alle drie toevoegen, daarna klaarzetten en pushen" on 29 December 2026 (Undo, time left, cover preloading). This approves push, merge and signed preview publication once CI passes. No live hardware experiments. [Scope](update-3-30-5.md). PR #89. One CI fix within scope: the phone queue hid songs without an id. Main `e87e92e`; published 29 December 2026 (Verify `52586511522`, Publish `52587663565`).

## GUI 3.30.4 LIKES — published

Candidate `2026.12.27-likes.6`, cache 134, based on published 3.30.3 (main `f38ca2c`). Light path. Waiting songs move up or down, and a balanced shuffle writes its order through Music Assistant, on TuneBox and owner phones. Asked "Zal ik dit klaarzetten als update 3.30.4 en pushen?", the owner answered "Ja, zet 3.30.4 klaar en push maar" on 27 December 2026. This approves push, merge and signed preview publication once CI passes. No live hardware experiments. [Scope](update-3-30-4.md). PR #88, main `dc1f3f8`; published 27 December 2026 (Verify `52113568902`, Publish `52114303484`). Two CI fixes within scope: a queue test selector and the shuffle placed in the page row on the 1280×400 screen. On 29 December 2026 the owner reported it installed and working ("Geïnstalleerd, werkt"), asking for dragging instead of arrows, larger and better aligned text, an exact volume slider and smoother animations (3.30.5).

## GUI 3.30.3 LIKES — published

Candidate `2026.12.27-likes.5`, cache 133, based on published 3.30.2 (main `979aefd`). Light path. Owner phones can turn the TuneBox screen off completely (Screen off). Asked "Zal ik "Scherm uit" klaarzetten als update 3.30.3?", the owner answered "Ja, zet 3.30.3 klaar en push maar" on 27 December 2026. This approves push, merge and signed preview publication once CI passes. No live hardware experiments. [Scope](update-3-30-3.md). PR #87, main `f38ca2c`; published 27 December 2026 (Verify `52105579554`, Publish `52106252159`). Installation not yet confirmed.

## GUI 3.30.2 LIKES — published

Candidate `2026.12.18-likes.4`, cache 132, based on published 3.30.1 (main `7b9479c`). Light path. On 18 December 2026 the owner reported that the Spotify Soloist links did not work and that a `.tar` file could not be uploaded. Asked "Mag ik 3.30.2 pushen, mergen en publiceren zodra de CI groen is?", the owner answered "Ja voeg al je suggesties toe" on 18 December 2026. This approves push, merge and signed preview publication once CI passes, with the phone-remote suggestions added to this update (rooms/Play along, library browsing, queue editing, crossfade and the TuneBox look; sound/EQ stays on TuneBox). No live hardware experiments. [Scope](update-3-30-2.md). PR #86, main `979aefd`; published 18 December 2026 (Verify `50392885535` attempt 2, after an unrelated `audio.spec.js:9` failure in its first attempt; Publish `50394783517`). On 19 December 2026 the owner reported liking working on phone and screen ("Likt gelukt") and then "Werkt allemaal". Play along, queue edits and crossfade from the phone, and the Spotify download and install, were not reported separately.

## GUI 3.30.1 LIKES — published

Candidate `2026.12.18-likes.3`, cache 131, based on published 3.30.0 (main `a4ca760`). Light path. On 18 December 2026 the owner asked for GUI improvement points, agreed to eight proposals (Discover hidden for now, English library errors, a touch-sized library bar, Retro ride moved from Now Playing to Settings, large page buttons, a brand that turns from faint to bold once the system is ready without blinking, a tidier queue and lower settings tiles), then asked for Like and screen rest on the phone remote, greyed for guests together with the settings, a smart owner/guest distinction and a check for what else is missing. Approval, 18 December 2026: "Daarna alles pushen" (after the work: push; with the earlier releases' practice this covers the review branch, CI, merge and signed preview publication once CI passes). [Scope](update-3-30-1.md). PR #85, main `7b9479c`; published 18 December 2026 (Verify `50382170761`, Publish `50383241325`). Installation and physical checks (Like from an owner phone, Rest/Wake, guest greying) not yet confirmed.

## GUI 3.30.0 LIKES — published

Candidate `2026.12.18-likes.2`, cache130, based on published3.29.12 (main `e682b1b`). Adds the optional current-song Like heart through the companion Music Assistant extension, with separate Spotify/Tidal acknowledgements and no playback or grouping commands. The3.29.12 stop-and-join fix is retained unchanged. Light path. Approval,18 December2026: the owner wrote "Ja, push en publiceer de TuneBox-update na geslaagde CI." This authorizes this candidate's review branch, pull request, required CI and fixes within scope, merge and signed preview publication only after the full configured CI passes. Physical button, touch, account-save and listening acceptance remain separate; no automatic Pi installation is requested. [Scope](update-3-30-0.md) · [Validation](update-3-30-0-validation.md). PR #84, main `a4ca760`; published 18 December 2026 (Verify `50304162328`, Publish `50305161671`). Recorded by the 3.30.1 bookkeeping.

## GUI 3.29.12 SETTINGS — published

Candidate `2026.12.18-settings.13`, cache 129, based on published 3.29.11 (main `fad0ff2`). On 18 December 2026 the owner reported that Play along in 3.29.11 answered "the room change could not be confirmed". Light path. Approval, 18 December 2026: asked "Mag ik 3.29.12 pushen, mergen en publiceren zodra alles groen is?", the owner wrote "ja go snel zonder testen!". This authorizes the 3.29.12 review branch, its pull request, merge without waiting for PR checks, and signed preview publication after the automatic Verify on main. It does not authorize live hardware experiments or physical confirmations. [Scope](update-3-29-12.md). PR #83, main `e682b1b`; published 18 December 2026 (Verify `50291378781`, Publish `50292350086`). Recorded by the 3.30.1 bookkeeping.

## GUI 3.29.11 SETTINGS — published

Candidate `2026.12.18-settings.12`, cache 128, based on published 3.29.10 (main `4f80f42`). On 18 December 2026 the owner asked for a hotfix: Play along told them to stop TuneBox's own music first and stayed silent ("doe dat automatisch, nu blijft het stil"). Light path. Approval, 18 December 2026: asked "Mag ik 3.29.11 pushen, mergen en publiceren zodra alle tests groen zijn?", the owner chose "Ja, alles zodra groen". This authorizes the 3.29.11 review branch, its pull request, required GitHub CI with fixes within scope, merge and signed preview publication once all configured checks pass. PR #82 merged as main `fad0ff2`; published 18 December 2026 (Verify `50288496567`, Publish `50289448526`). The owner then reported that Play along answered "the room change could not be confirmed" (fixed in 3.29.12). It does not authorize live hardware experiments or physical confirmations. [Scope](update-3-29-11.md).

## GUI 3.29.10 SETTINGS — published

Candidate `2026.12.17-settings.11`, cache 127, based on published 3.29.9 (main `41e17b9`). The owner asked on 17 December 2026 how swiping could be smoother, kept the slide pause on condition that the Retro ride dims, and asked for new bar defaults (player bar stays, menu bar hides after 90 s). Light path. Approval, 17 December 2026: the owner wrote "Ja" and "En daarna pushen" (push once the local test run is green). This authorized the 3.29.10 review branch, its pull request and required GitHub CI with fixes within scope. Told that 3.29.10 was pushed as PR #81 and that merge and publication would be asked once GitHub was green, the owner replied "Doe maar" on 17 December 2026. This authorizes the merge and signed preview publication once all configured checks pass. PR #81 merged as main `4f80f42`; published 17 December 2026 (Verify `50160655970`, Publish `50161813176`). On 18 December 2026 the owner wrote "ja geweldige update!". It does not authorize live hardware experiments or physical confirmations. [Scope](update-3-29-10.md).

## GUI 3.29.9 SETTINGS — published

Candidate `2026.12.17-settings.10`, cache 126, based on approved 3.29.8 (main `656d75a`). The owner asked on 17 December 2026 for swipes from the top and bottom third, tabs that move at the bar's speed, the settings gear staying in place on Search, an aligned line under "DAW TuneBox", and a check for GUI stutter while music plays. Light path. Approval, 17 December 2026: asked "Mag ik GUI 3.29.9 pushen en de PR openen?", the owner wrote "Ja push maar". This authorized the 3.29.9 review branch, its pull request and required GitHub CI with fixes within scope. After all eleven PR #80 checks passed, asked "Mag ik PR 80 mergen en 3.29.9 als preview publiceren?", the owner chose "Ja, mergen en publiceren" on 17 December 2026. This authorizes the merge and signed preview publication once the main checks pass. PR #80 merged as main `41e17b9`; published 17 December 2026 (Verify `50090486193`, Publish `50091763217`). It does not authorize live hardware experiments or physical confirmations. [Scope](update-3-29-9.md).

## GUI 3.29.8 SETTINGS — published

Candidate `2026.12.16-settings.9`, cache 125, based on installed 3.29.7 (main `72d1393`). After reporting 3.29.7 installed and working, the owner asked: "haal de measuring tempo melding en de 4 bolletjes weg". Changes: the count lights with their tempo label and switch are removed, and the "measuring tempo" note is gone from Now Playing and the Retro ride label. Light path. Approval, 16 December 2026: asked "Mag ik 3.29.8 (tel-lampjes en de melding "tempo meten…" weg) pushen en publiceren zodra alle controles op GitHub groen zijn?", the owner wrote "ja push maar". This authorizes this 3.29.8 review branch, required GitHub CI and fixes within scope, merge and signed preview publication once all configured checks pass. It does not authorize live hardware experiments; physical acceptance remains separate. [Scope](update-3-29-8.md). PR #79, main `656d75a`; published 16 December 2026 (Verify `49802739089` attempt 2 after an unrelated flaky volume check, Publish `49804746459`).

## GUI 3.29.7 SETTINGS — installed

Candidate `2026.12.16-settings.8`, cache 124, based on installed 3.29.6 (main `e36928d`). On 16 December 2026 a first 3.29.6 install attempt failed for an unknown reason (no report was taken); the published package itself verified, planned `none` and started cleanly, and a second attempt installed ("nu installeert ie wel... gek"). After using it the owner wrote: "light organ mag weg, is heel lelijk. en de ring om de album is mooi maar de beat is niet altijd 4 wartsmaat he". Changes:

- the light organ visualizer removed (a stored choice reads as off);
- the bar length (three or four beats) measured from the bass accent around each beat, in power, with no beat one claimed when none stands out; count lights follow the measured bar.

Light path. Approval, 16 December 2026: asked "Mag ik 3.29.7 (Lichtorgel weg, maat van 3 of 4 tellen herkennen) pushen en publiceren zodra alle controles op GitHub groen zijn?", the owner wrote "ja". This authorizes this 3.29.7 review branch, required GitHub CI and fixes within scope, merge and signed preview publication once all configured checks pass. It does not authorize live hardware experiments; physical acceptance remains separate. All eleven review checks passed on `d1f1c9b`. PR #78, main `72d1393`, Verify `49776084292`, Publish `49777120092`, published 16 December 2026. On 16 December 2026 the owner reported it installed and working ("Geïnstalleerd, werkt") and asked to remove the "measuring tempo" note and the four count lights (3.29.8). [Scope](update-3-29-7.md).

## GUI 3.29.6 SETTINGS — installed

Candidate `2026.12.15-settings.7`, cache 123, based on published 3.29.5 (main `aab9057`). When approving 3.29.5 the owner asked for a visualizer now that the tempo holds ("kunnen we nog een visualizer bedenken nu we het tempo goed hebben?"). Four beat looks were proposed: a pulse ring around the cover, count lights, a breathing light and a light organ. Changes:

- one beat source with bar and phrase counting on the locked tempo;
- the four looks, coloured from the cover, with three switches under Settings → Visualizer and Light organ as a fourth visualizer.

Light path. Approval, 15 December 2026: the owner wrote "Allevier en daarna pushen". This authorizes all four looks, this 3.29.6 review branch, required GitHub CI and fixes within scope, merge and signed preview publication once all configured checks pass. It does not authorize live hardware experiments; physical acceptance remains separate. Locally, eight browser failures were fixed within scope before review. All eleven review checks passed on `977f4ae`. PR #77, main `e36928d`, Verify `49680482856`, Publish `49681371141`, published 16 December 2026. On 16 December 2026 the owner reported that a second install attempt worked after a first failed one, and then used the looks on the panel. [Scope](update-3-29-6.md).

## GUI 3.29.5 SETTINGS — published

Candidate `2026.12.15-settings.6`, cache 122, based on published 3.29.4 (main `1a48fe9`). On 15 December 2026 the owner reported 3.29.4 working ("1 ja werkt / 2 ja kalm genoeg") and asked for a steady per-song tempo synced to the PCM stream, priority for header and footer controls, and arrows that form one whole with the bars. Changes:

- one locked tempo per song, with the PCM stream only aligning the beat;
- live updates as interruptible transitions, and an immediate bar slide;
- tabs cut from the bar lines.

Light path. Approval, 15 December 2026: asked "Mag ik 3.29.5 pushen en publiceren zodra alle controles groen zijn?", the owner wrote "Ja kunnen we nog een visualizer bedenken nu we het tempo goed hebben?". This authorizes this 3.29.5 review branch, required GitHub CI and fixes within scope, merge and signed preview publication once all configured checks pass. The new visualizer idea is not part of 3.29.5. It does not authorize live hardware experiments; physical acceptance remains separate. The first review run found two problems, both fixed within scope: the deferred bar state lagged behind a drag on a busy runner (`footer-autohide.spec.js:66`), and the open header tab touched Now Playing in the widgets look (`release-3-29-2.spec.js:51`). Seeks were also made urgent. All eleven review checks passed on `ee76430`. PR #76, main `aab9057`, Verify `49666524502`, Publish `49667568105`, published 15 December 2026. Installation not yet confirmed. [Scope](update-3-29-5.md).

## GUI 3.29.4 SETTINGS — published

Candidate `2026.12.15-settings.5`, cache 121, based on installed 3.29.3 (main `443da8c`). On 15 December 2026 the owner reported 3.29.3 installed ("Ja werkt goed") and asked for animated mode changes on Now Playing, arrows that move with the bars, a check of a black bar under the full-screen Retro ride, and further visual points; then: "Nu is dat paarse kader weer niet uitgelijnd met de album art". The Retro ride panel now lines up with the cover; Now Playing elements glide on a mode change; both arrows move with their bars; the queue is more readable. The black bar was not reproduced with 3.29.2 or later. Light path. Approval, 15 December 2026: asked "May I push 3.29.4 and publish it once all checks are green? And should points 1–3 go in too?", the owner wrote "Ja pushen". This authorizes this 3.29.4 review branch, required GitHub CI and fixes within scope, merge and signed preview publication once all configured checks pass; the three further visual points were not approved and stay out. It does not authorize live hardware experiments; physical acceptance remains separate. The first review run found that the settings arriving just after a start also glided Now Playing (`flow.spec.js`); the first 1.5 s after a start now settles in place. All eleven review checks passed on `d96f06a`. PR #75, main `1a48fe9`, Verify `49638585369`, Publish `49639686994`, published 15 December 2026. On 15 December 2026 the owner reported it working ("1 ja werkt / 2 ja kalm genoeg": the Retro ride without a black bar and calm enough glides); no health readback was supplied. [Scope](update-3-29-4.md).

## GUI 3.29.3 SETTINGS — published

Candidate `2026.12.15-settings.4`, cache 120, based on published 3.29.2 (main `b1a5925`). On 15 December 2026 the owner asked: "uitlijning van now playing is niet helemaal correct, heb je dat gezien?" The overlay header layout kept a fixed 134 px page top after the header grew to 124 px, so Now Playing sat 10 px instead of 22 px below the header and the open-header pull covered the source chip in the widgets look. The page top now follows the header height and the pull sits on the header line. Light path. Approval, 15 December 2026: asked "May I push 3.29.3 (Now Playing alignment) and publish it once all checks are green?", the owner wrote "yes". This authorizes this 3.29.3 review branch, required GitHub CI and fixes within scope, merge and signed preview publication once all configured checks pass. It does not authorize live hardware experiments; physical acceptance remains separate. All eleven review checks passed on `c37459a` (after updating the flow-header test for the pull on the header line). PR #74, main `443da8c`, Verify `49575618917`, Publish `49576856127`, published 15 December 2026. On 15 December 2026 the owner reported it installed and working ("Ja werkt goed"); no health readback was supplied. [Scope](update-3-29-3.md).

## GUI 3.29.2 SETTINGS — published

Candidate `2026.12.15-settings.3`, cache 119, based on installed 3.29.1 (main `2d8896f`). On 15 December 2026 the owner asked: "Header en footer nog groter en dikkere lijnen, en swipen over de hele breedte beschikbaar maken. Welke punten stel jij verder voor? Zoeken voelt soms haperig." Header 112 → 124 px and player bar 178 → 196 px with thicker icon lines and dividers; on Settings the player bar returns from a full-width bottom strip; search keys redraw only the keyboard and suggestions no longer dim or jump while loading. The owner then added: "Toetsenbord letters groter", "Now playing staat dubbel en te kleine tekst", "Die lichte visualizer moet via lichte animatie instelling gaan. En de musiclanr animatie is mooi maar moet fullscreen" and "Verder lijkt volume nog steeds sterk af te nemen bij instellen warme klank dsp". Larger keyboard letters; Now Playing once on the Settings overview at 22 px; the visualizer cycles off/spectrum/meters and shows light bars under Graphics → Smooth; the Retro ride covers the whole screen; the 3.28.9 make-up (0–3 dB, under the saved limit, owner's choice for automatic sound on 9 December 2026) is extended to a manual sound, estimated from the amplifier's reported EQ. Light path. Approval, 15 December 2026: asked whether the make-up may also cover a manual Warm or Soft sound and whether 3.29.2 may be pushed and published, the owner wrote "1 jawel als het nodig is. 2 ja". This extends the 3.28.9 make-up to manual sound within the same limits (at most 3 dB, never above the saved volume limit, never while muted or at 0, not during installs or measurements) and authorizes this 3.29.2 review branch, required GitHub CI and fixes within scope, merge and signed preview publication once all configured checks pass. It does not authorize live hardware experiments; physical acceptance remains separate. All eleven review checks passed on `40455ec`. PR #73, main `b1a5925`, Verify `49545574183`, Publish `49546621307`, published 15 December 2026. Installation not yet confirmed. [Scope](update-3-29-2.md).

## GUI 3.29.1 SETTINGS — published

Candidate `2026.12.13-settings.2`, cache 118, based on installed 3.29.0. Reported by the owner on 13 December 2026: a room was playing and TuneBox showed the note that it must join the room to play along, but the button was missing and joining did not work; TuneBox could control the Rivo's music but stayed silent itself. Now Playing and Rooms offer Play along for a compatible room, using the existing confirmed `join` action and its checks. Before the push, the owner also asked: "Maak tekst groter en de header en de footer ook een slag. En de settings banner met onderwerpen is visueel niet helemaal goed." Text, header and player bar are one step larger (same bar heights), and the settings topic strip is one tidy line of pills. The owner then asked: "Kunnen we de footer laten verdwijnen bij settings pagina om het scrollen te vermijden? Met dezelfde functionaliteit om terug te krijgen zoals bij now playing." Settings now opens without the player bar and the same pull brings it back. Light path. On 13 December 2026 the owner wrote "Als dit werkt mag je pushen. Geef een ETA en doe het snel"; scope: review branch, required CI and fixes within scope, merge and signed preview publication once all configured checks pass. Review CI caught two in-scope fixes: the player bar stayed hidden after leaving Settings, and older tests that assumed a visible bar on Settings or 42 px header icons were updated. A Now Playing button beside the Settings pull keeps the return one tap away. All eleven review checks passed on `96fcd0e`. On main, one Chromium shard failed once on a test-route race (`lively.spec.js:42`, "Route is already handled!"; it passed on review and locally); that failed job was re-run unchanged and passed. PR #72, main `2d8896f`, Verify `49169841075` (attempt 2), Publish `49170979378`, published 13 December 2026. On 13 December 2026 the owner reported it installed and working ("Het werkt"); no health readback or separate per-feature checks were supplied. [Scope](update-3-29-1.md).

## GUI 3.29.0 SETTINGS — published

Candidate `2026.12.12-settings.1`, cache 117, based on main 3.28.13 (`1d2674a`). Includes deliberate slider gestures, 29 clearer settings pages, fixed navigation/save rows and guided room/microphone calibration; an original retro road behind ordinary Now Playing (no separate full-screen mode), measured beat timing and bounded drawing; and the input-lock repair for overlapping preparation/shutdown overlays. Existing local volume, sound readback, automatic-sound make-up, disabled/suspended PCM policy, complete installer and accepted 3.28.3 host/progress baselines are preserved. The complete package takes the light path with no host changes. [Settings scope](settings-pages.md) · [Settings validation](settings-pages-validation.md) · [Retro scope](retro-party-effects.md) · [Retro validation](retro-party-effects-validation.md).

Approval, 13 December 2026: after the completed local changes, validation results and preview were presented, the owner wrote "Push alles". This authorizes this complete 3.29.0 review branch, required GitHub CI and fixes within scope, merge and signed preview publication after all configured checks pass. It does not authorize live hardware experiments or enabling PCM capture, PD negotiation or a louder volume automatically. Physical Pi acceptance remains separate. Local source before the approval record: `bb9102cbd0842131dae07518a182f5b560878bc7` (including settings commit `79b3be6`). PR #71, main `04b25c9`, Verify `49046892988`, Publish `49047407359`, published 13 December 2026. On 13 December 2026 the owner reported it installed ("Laatste update geïnstalleerd") and reported the missing Play along button addressed in 3.29.1.


## GUI 3.28.13 RECOVERY — published

Candidate `2026.12.09-recovery.12`, cache 116, based on published 3.28.12. Requested by the owner on 9 December 2026: prompts such as joining a group and all other messages go through the notification centre (the owner chose notification centre only, no pop-up); the bars slide in and out more slowly by default (0.7 s); tapping the album keeps everything collapsed; easier setup with a focus on music (the owner chose an empty state that leads to music). Light path. On 9 December 2026 the owner answered "Ja" to "Mag ik 3.28.13 pushen en publiceren zodra de laatste tests groen zijn?"; scope: review branch, required CI, merge and signed preview publication. All eleven review checks passed on the first run. PR #70, main `1d2674a`, Verify `48344535372`, Publish `48345746401`, published 9 December 2026. On 9 December 2026 the owner reported it installed and working ("Ja werkt"); no health readback or separate per-feature checks were supplied. [Scope](update-3-28-13.md).

## GUI 3.28.12 RECOVERY — published

Candidate `2026.12.09-recovery.11`, cache 115, based on published 3.28.11. Requested by the owner on 9 December 2026 after 3.28.11: the unlock was "nog steeds lelijk en haperig"; using the footer or flipping the album brought the bars back; the footer had no down pull; the volume slider should be smoother without a constant spinner; with the menu collapsed a notification needing attention should drop in from the top; the faded top-left mark was gone. A number-pad unlock card without the docked keyboard or blur; bars return only through deliberate actions; faded mark, dropping bell and hide pull; a continuous volume thumb with fewer shell renders and a spinner only after 0.7 s. Light path. On 9 December 2026 the owner answered "Ja" to "Mag ik 3.28.12 pushen en publiceren zodra de laatste tests groen zijn?"; scope: review branch, required CI, merge and signed preview publication. CI caught two fixes within scope: the volume control now releases its held value once the request lane is idle, and the device-readiness test follows the deliberate-bars rule. PR #69, main `8ed64c6`, Verify `48337729451`, Publish `48338915318`, published 9 December 2026; installation not yet confirmed. [Scope](update-3-28-12.md).

## GUI 3.28.11 RECOVERY — published

Candidate `2026.12.09-recovery.10`, cache 114, based on published 3.28.10. Requested by the owner on 9 December 2026: selecting the AirPlay group "Muziek" moved the controls but gave no sound. Music Assistant cannot group TuneBox (Squeezelite) with AirPlay; the owner agreed to a note ("ja doe maar"). Also requested: a better unlock animation and verification of the install timer. The timer stood still between status reads; it now counts every second. Light path. On 9 December 2026 the owner approved it with "push" after being asked to push and publish 3.28.11; scope: review branch, required CI, merge and signed preview publication. Local checks: 776 unit tests, the unlock browser test and all 16 offline production tests passed. CI found that unlocking on "Done" disabled the Unlock button in existing flows; it was removed (Done only closes the keyboard). PR #68, main `d0c098e`, Verify `48327064011`, Publish `48328178102`, published 9 December 2026; installation not yet confirmed. [Scope](update-3-28-11.md).

## GUI 3.28.10 RECOVERY — published

Candidate `2026.12.09-recovery.9`, cache 113, based on installed 3.28.9. Requested by the owner on 9 December 2026 after a reboot fixed the group controls: show the local volume in the listen-along question, look for more bugs, and check why skipping from TuneBox fails while Rivo leads. Group transport commands now go to the leader; the listen-along question uses the local amplifier volume; a room measurement offers the way back to the group it left; the volume make-up waits during measurements. The visible cursor was traced to the HDMI-CEC pointer inputs (read-only checks by the owner); its udev fix needs a system update. Light path. [Scope](update-3-28-10.md).

Approval, 9 December 2026: "Je mag het pushen en doe het sneller". Scope: these 3.28.10 changes, review branch, CI, merge and signed preview publication. The cursor udev rule is not included.

Publication, 9 December 2026: PR #67, all eleven review checks passed on head `e109a59`; squash-merged as main `0fb4234`. Verify `48310080154` and signed Publish `48311014661` passed. Installation and the group controls on the device are not yet confirmed.

## GUI 3.28.9 RECOVERY — published

Candidate `2026.12.08-recovery.8`, cache 112, based on installed 3.28.8. Requested by the owner on 8 December 2026: debug the volume sag when automatic sound switches on; keep the header and footer in view after a start; faint see-through pulls after collapsing; a background that runs behind the header and footer with widgets. The sag is explained by the cuts-only voicing (about −1.3 dB for Warm and −1.8 dB for Bass focus at the default 70 %).

Approval, 9 December 2026: offered three options for the sag (leave it, change the host voicing, or make it up automatically) and asked whether to push, the owner answered: "3 lijkt me goed voor vraag 1. en vraag 2, ja push!" Scope: automatic make-up of the estimated voicing drop on the local amplifier (0–3 dB, capped at the saved volume limit, never while muted or at 0), the three display changes, the 3.28.8 installation note, review branch, CI, merge and signed preview publication. The rule that TuneBox never raises the volume by itself is lifted for this make-up only; gains, headroom, power limits and the cuts-only EQ stay unchanged. Light path. [Scope](update-3-28-9.md).

Publication, 9 December 2026: PR #66, all eleven review checks passed on head `f9070fe`; squash-merged as main `0e32ddd`. Verify `48270299657` and signed Publish `48271212906` passed. Installation, the make-up on the device and physical listening are not yet confirmed.

Owner report, 9 December 2026: "ja het werkt, volume blijft nu gelijk lijkt het." Installed; the level seems to stay the same when automatic sound switches on (by ear, not measured). Reported in the same message: returning to the playing group from TuneBox after the sound setup does not work, and the cursor is visible again. Both are under investigation.

## GUI 3.28.8 RECOVERY — published

Candidate `2026.12.08-recovery.7`, cache 111, based on published 3.28.7 (main `5dc8b80`). Requested by the owner on 8 December 2026: a keyboard overhaul (docked, slides up, blurs everything except the field, better feedback, smoother), header and footer kept on screen while touching, and a phone remote in the TuneBox style with everything added since the remote was built. Light path; no host files change. [Scope](update-3-28-8.md).

Approval: on 8 December 2026, after the local results (766 unit tests, 384 browser tests), the owner wrote "oke push maar". This covers the 3.28.8 review branch, required CI and fixes within its scope, squash merge and signed preview publication after the full CI passes. It also covers pushing the local 3.28.7 publication record. It does not cover hardware experiments or physical confirmation.

PR #65 merged as main `90d458b48e60f8b1efc32d8badece04c65bfd9cf` after all eleven review checks passed (one offline remote test was first updated for the new tabs). Main Verify `48055770561` and signed publication `48056701246` (including the channel check) passed on 8 December 2026. On 8 December 2026 the owner reported that it works and looks good ("ja het werkt, ziet er goed uit!"). No health readback was supplied, and checks per feature were not reported separately.

## GUI 3.28.7 RECOVERY — published

Candidate `2026.12.07-recovery.6`, cache 110, based on published 3.28.6. On 7 December 2026 the owner asked "Is crossfader mogelijk?" and had never seen the option ("Nee niet gezien"). The cause: current Music Assistant keeps crossfade in its global queue settings, not in the player settings that TuneBox read. While testing 3.28.6, the owner added more requests the same day: tap and drag for the footer and menu bar, shadows under the seek bar and on the flipping cover, a calmer track radio pop-up, an "i" in the footer, a transparent volume pop-up (default on), settings with a category drawer and sub-pages, and a Now Playing mode "Visual effects". Scope in [update-3-28-7.md](update-3-28-7.md). On 7 December 2026 the owner approved it ("Push"). That covers the review branch, the required CI and fixes within this scope, merge, and signed preview publication once the full CI passes. It does not cover any hardware experiment, nor a check of the crossfade write against the owner's Music Assistant. PR #64 passed all eleven review checks on `e31c0f0` and was squash-merged as main `5dc8b80` (`5dc8b801256fdcda89c1f3563cf8c950ea35b6ed`). Verify `47933040526` and Publish signed preview `47933920623` passed on 7 December 2026. Installation, the crossfade write on the owner's Music Assistant and physical checks are not yet confirmed.

## GUI 3.28.6 RECOVERY — published

PR #63 merged as main `7ba851aaa76060688aabd2f2b87d87918d646db3` after all eleven review checks passed. Main Verify `47911431369` and signed publication `47912365160` (including the channel check) passed on 7 December 2026. Installation and physical acceptance are not yet confirmed.

Candidate `2026.12.07-recovery.5`, cache 109, based on published 3.28.5. Requested by the owner on 7 December 2026: "Instelbaar dat ook footer automatisch kan verdwijnen. Default na 10 seconden. Omhoog halen is op plek van footer tikken." Also a menu bar that only slides up, rounder and clearer pulls, and better alignment of the visualizer and the right side of Now Playing. Scope in [update-3-28-6.md](update-3-28-6.md). On 7 December 2026 the owner approved it ("Push"). That covers the review branch, the required CI and fixes within this scope, merge, and signed preview publication once the full CI passes. It does not cover any hardware experiment.

## GUI 3.28.5 RECOVERY — published

PR #62 merged as main `b9a8b009273b58f4b54444fc53f6df7e0748870d` after all eleven review checks passed. Main Verify `47896955297` and signed publication `47897913604` (including the channel check) passed on 7 December 2026. Installation and physical acceptance are not yet confirmed.

Candidate `2026.12.07-recovery.4`, cache 108, based on published 3.28.4. Requested by the owner on 7 December 2026: a cleaner footer, mainly the volume part, a top-centre volume pop-up with a warning above a threshold, and Keep playing out of the footer ("Misschien die toch naar het menu onder afspelen verplaatsen?"). While it was being built, the owner removed the percentage from the footer ("Percentage weg") and then from the pop-up ("mag ook uit de pop-up"). The PCM enable steps are kept with this update, as the owner asked. Scope in [update-3-28-5.md](update-3-28-5.md). On 7 December 2026 the owner approved pushing it once ready ("Push zodra klaar"). That covers the review branch, the required CI and fixes within this scope, merge, and signed preview publication once the full CI passes. It does not cover lifting the PCM suspension or any hardware experiment.

## GUI 3.28.4 RECOVERY — published

PR #61 merged as main `1a0222c102fbc07648239bab58c20520d0ead34d` after all eleven review checks passed. Main Verify `47848887351` and signed publication `47849932901` passed; the public channel check selected `2026.12.07-recovery.3` for this exact commit on 7 December 2026. Installation and physical acceptance are not yet confirmed.

Skip without flashback, footer motion, cleaner Now Playing, light bars visualizer and a simpler Spotify phone setup; scope in [update-3-28-4.md](update-3-28-4.md). Requested by the owner on 7 December 2026, who also asked not to push yet ("push 3.28.4 nog niet. eerst dit toevoegen"). librespot research: [librespot-proposal.md](librespot-proposal.md). On 7 December 2026 the owner approved pushing it ("Push"). That covers the review branch, the required CI and fixes within this scope, merge, and signed preview publication once the full CI passes. It does not cover lifting the PCM suspension or any hardware experiment. Pushing needs the owner's approval for this update.

## GUI 3.28.3 RECOVERY (hotfix) — published

PR #60 merged as main `8b247806ff782d639780020487bd5a6b56ecd04a` after all eleven review checks passed (one browser failure in the standalone-sources fixture was fixed first: its 32 % level sat above the default 40-step ceiling, which shows as 13 % on the natural scale). Main Verify `47838241133` and signed publication `47839161844` passed; the public channel check selected `2026.12.07-recovery.2` for this exact commit on 7 December 2026. On 7 December 2026 the owner reported the installation as successful ("installatie van .3 was succesvol!"); no health readback or listening report was supplied. The light-path fixture is now `tests/fixtures/ota-3.28.3`.

The scope is in [hotfix-3-28-3.md](hotfix-3-28-3.md): a natural local volume scale without a level change on update, tone read-back, and preloaded album facts. On 7 December 2026 the owner asked for it to be built as a hotfix ("ja bouw dit als hotfix inderdaad!"). On 7 December 2026 the owner approved pushing it ("Push"). That covers the review branch, the required CI and fixes within this scope, merge, and signed preview publication once the full CI passes. It does not cover hardware experiments or physical confirmations.
## GUI 3.28.2 RECOVERY — publication approved

On 6 December 2026, after the completed local hotfix and validation were presented, the owner replied “Pushen”. This approves the reviewed GUI 3.28.2 candidate (`2026.12.06-recovery.1`, cache 105; local implementation `5b47d3c4bdd2e333d06931f4678c9de2f8212e31`), its review branch, configured CI and fixes within scope, squash merge and signed preview publication after all configured checks pass. No new PD request, voltage change, physical experiment or automatic startup opt-in is authorized.

Scope: power recovery without a mandatory MA connection when the local output is verified silent; relative ordinary tone controls and presets/defaults that preserve established channel gain; current installation progress instead of stale failure copy; continuous update dimming through Checking and display-service restarts, with a clear screen notice; configurable user attenuation (default 2%, 0–10%), a matching slider fade, volume-to-unmute and independent local master control. Safety mute stays immediate zero. Exactly ten source host dependencies require deliberate system maintenance; the complete system installer and updater service/timer templates are unchanged. Preserve all calm-install phases, historical fixtures, the original project signing key and the accepted 3.28.1 delivery.

Local validation before approval: 749 JavaScript and 159 Python tests, 73 Chromium and 85 WebKit journeys covered with documented corrections/rechecks, 16 production/offline cases, zero dependency audit findings, build and a complete 523-file local package verification. The existing software's separately authorized DSP recovery was confirmed audible at the established −9 dB gains. New attenuation/dimming and installed build/reboot acceptance remain for an authorized Pi update. [Scope](hotfix-3-28-2-recovery.md) · [Validation](hotfix-3-28-2-validation.md).

## GUI 3.28.1 SOURCES — installed preview

On 6 December 2026 the owner requested deeper debugging after repeated SOURCES installation failures. Read-only device checks accepted the signed candidate and identified a failed PD qualification blocking the local player, producing MA `player-missing` and rejection by the old system installer's connected-player gate. The active 15 V contract and earlier qualification error are observations, not permission to change PD or invent a cause for the voltage transition.

After the concrete repair, first-upgrade requirement and local validation were presented, the owner replied “ja go” to publishing 3.28.1 with the one-time updater repair after GitHub checks. This covers the review branch, configured CI and scope fixes, merge and signed preview publication. It does not authorize live PD requests, disabling the audio power guard, changing startup preferences, fabricated qualification or physical experiments.

Release `2026.12.06-sources.1`, cache 104, preserves the calm installer and every later host-maintenance phase. It forwards explicit root manual/automatic intent, uses the existing local-silence proof for a manual offline install and retains strict scheduled installation and device guards. It saves bounded private subprocess diagnostics. The byte-pinned one-time repair updates only three updater modules and their integrity inventory before the normal GUI upgrade; no release slot or installed app identity changes during that repair. The old 3.28.0 candidate itself is not altered. [Diagnosis, delivery and validation](hotfix-3-28-1-offline-maintenance.md).

At approval, local checks passed: 723 JavaScript, 158 Python (including ten real file-publisher repair cases and the failed-PD-proof regression), ten Chromium install journeys, sixteen production/offline journeys, the build and release packaging. GitHub CI, publication, the first upgrade on the owner's installed updater and physical Pi acceptance are still pending at this record.

PR #58 was squash-merged as `bce4d3597696097d18d1bf6a9441b92edea67223`; its tree `e1b0295613d4d1323c3cc7b302518961e3110b0d` matches approved review head `d32aa06d67c47f6e3ed7140b521a344e362f97ee`. All eleven review checks passed in `47633930554`, and all eleven main checks passed in `47634454162` (723 JavaScript, 158 Python on Node 22/24, 348 Chromium, 16 production/offline, 12 configured WebKit; production audit clear). Signing/publication `47634871721` uploaded all three assets. The public archive is 20,369,167 bytes, SHA-256 `b58acf261a58752d09b6ca37fd33abbd674fff12bb0960f3583935bf9d6d16ca`; its original-key Ed25519 signature, complete 522-file inventory, cache 104 and exact repair-module bytes passed verification. The anonymous standard selector returned this commit/release/sequence with `public: visible`; the publisher's final cache check is still pending. The release description was updated and read back exactly. First-hop delivery was additionally tested in an isolated Cloud fixture with real accepted TOUCH source files and actual immutable GitHub downloads. Device installation and power/audio acceptance remain open. These notes stay local for the next authorized release.

On 6 December the owner supplied `complete` maintenance, `installed` for main `bce4d3597696097d18d1bf6a9441b92edea67223`, service success at 11:00:40 CET, and a matching healthy GUI 3.28.1 readback. The service attempt lasted about two minutes; full maintenance completed in 81 seconds. An old failure label was seen during that successful new attempt; investigate its public-progress carryover without removing the private failed-maintenance latch. The accepted source payload is pinned in `tests/fixtures/ota-3.28.1`.

The owner then explicitly requested immediate MA recovery without another hotfix. Existing manager operations backed up power settings/startup/qualification to `/var/lib/daw-one-updater/power-recovery-p35itadl`, switched the three automatic PD startup options off, kept the local master muted at 5%, and restarted Squeezelite/backend. The owner reported `Music Assistant: connected` and `Speler: active`. This changes an optional startup policy, not hardware voltage or qualification. Original proof remains failed; no PD request was sent. The manufacturer documents 7–26 V for the Louder HAT/Plus ([source](https://github.com/sonocotta/raspberry-media-center)); the last observed 15 V is within that range. Do not automatically restore startup opt-in or a louder volume. Audible output and reboot recovery are not yet confirmed. The permanent power/MA recovery fix is now requested locally; a new publication requires its own approval.

## GUI 3.28.0 SOURCES — published preview

On 5 December 2026 the owner requested local Music Assistant and Spotify Connect choices in first start, then explicitly asked for standalone operation and controls that match the selected source: “Bouwen maar”. This authorizes implementation, local builds and tests. It does not authorize pushing a branch, merging, signed publication, deployment or live hardware experiments. The earlier FOOTER publication approval is specific to FOOTER.

After the local build and its remaining test scope were presented, the owner separately approved on 5 December 2026 with “Ja doe maar daarna pushen”. This authorizes finishing validation, the SOURCES review branch, configured CI and scope fixes, merge and signed preview publication after all required checks pass. It does not authorize live account, audio, PD, GPIO or resource experiments on the Pi. Publication and physical acceptance remain separate.

Release `2026.12.05-sources.1`, cache 103, builds on published FOOTER main `ca5f6f1af1b3b4bc90c62d5b508f354a7102f71c`. This is a deliberate system update: bounded source-software jobs, private Spotify audio ownership, owner-supplied Soloist software/key, local MA installation and explicit own-player reconnection. Preserve dim confirmation, calm install phases, runtime integrity, independent HAT volume, GPU choice and channel gains. Optional sound/sync setup remains skippable. [Scope](standalone-sources.md) · [Validation](standalone-sources-validation.md). Installation, account pairing, physical audio/recovery and Pi co-hosting acceptance remain open.

PR #57 was squash-merged as `ebe78a159bb6b1ecab453272fe22ff33148900dd`. Corrected review head `6b0fb1f6369ad0df2b7e0a8861483d24eb5d7b4d` and main share tree `0862078626c1cfdd368798db78dcdca581e8dc57`. All eleven review checks passed in `47584319713`, and all eleven main checks passed in `47584817063`. Signing/publication `47585192815` passed; its public-channel check at 23:59:02 UTC on 5 December selected this exact commit/release with `public: visible`. All three OTA assets are public, and the release description was updated and read back. These publication notes are local pending the next authorized source update, avoiding an OTA solely for bookkeeping.

## GUI 3.27.4 FOOTER — published preview

On 4 December 2026 the owner reported that TOUCH installed successfully and felt good, but identified remaining small footer text. They accepted local implementation of the proposed readability correction with “oke en nu?”. On 5 December 2026 they replied “Ja” to the explicit request to publish 3.27.4. This separately authorizes its review branch, configured CI and scope fixes, merge and signed preview publication after checks pass. No live hardware experiment is authorized. [Scope](footer-readability.md) · [Validation](footer-readability-validation.md).

PR #56 was squash-merged as `ca5f6f1af1b3b4bc90c62d5b508f354a7102f71c` after all eleven review jobs passed in `47501877377`; the merged tree matches the reviewed tree. All eleven main jobs passed in `47502389705`. Signed preview publication `47502791718` passed, and its final channel check selected `2026.12.04-footer.1` with `public: visible`. The release contains all three signed OTA assets. Installation and physical readability have not yet been confirmed. These post-publication notes are local pending the next authorized source update.

## GUI 3.27.3 TOUCH — installed preview

Prepared locally on 3 December 2026 for the owner's prototype feedback: precise footer volume, combined minus/plus mute, shorter Radio, touch-scroll library pages, clean headings and direct search selection. Integrated main `68b3ddf` to retain the newer dim repair. The owner then requested all four proposed additions with “allevier erbij”: restored browse position, a large item-action menu, five recent searches with Clear and one-percent volume steps. They authorized publication with “en daarna pushen”. This covers the extended TOUCH review branch, configured CI and scope fixes, merge and signed preview publication after checks pass. Other suggested features remain proposals. No hardware experiment is authorized. [Scope](touch-browse.md) and [validation](touch-browse-validation.md). PR #55 merged as `d1a57ebd9cce2e51827d38121273b23d20ec0d56`, with the same tree `9203b808c624966726b1de282dbeab155aa6cb77` as review head `a08580a43dfbcc98faea7ecb17fccd921ea51e7b`. All eleven review jobs (47231158807) and eleven main jobs (47232007853) passed. The signed assets were published on 4 December 2026 in 47232716384; its public-channel check confirmed this exact commit/release with `public: visible` at 00:48:17 UTC. [Signed release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-d1a57ebd9cce2e51827d38121273b23d20ec0d56). The owner reported successful installation on 4 December 2026. This confirms the reported install outcome; detailed touch/audio tests and a fresh health/version readback remain unobserved.

## GUI 3.27.2 LOCAL (hotfix) — installed

Device health on 3 December 2026 confirmed `2026.12.03-local.2`, main `68b3ddf660762bb59047757d055a07185ca4ba35`. This is evidence of the installed software version, not complete physical acceptance.


The scope is in [hotfix-3-27-2.md](hotfix-3-27-2.md): installs no longer stop with "display has not confirmed dimming" from a bright screen.

### Approval

On 3 December 2026 the owner approved with "Ja push". The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.27.1 LOCAL — published

Published on 3 December 2026 through PR #53, main `6f7dd3ecca2dca3fba6c4ea1cc6d6eedff86f57f`, source tree `b96a9168754b1d3cd25d4ee4c7cef30d321b9fe8` (identical to reviewed head `34c679101be217123f9928a1fdb48b7f1ce538de`). All eleven review jobs passed in 47089221610 and all eleven main jobs in 47090159618. Coverage: 667 JavaScript and 139 Python cases on each of Node 22/24, 322 Chromium, 16 production/offline and 12 configured WebKit cases; production audit is clear. [Validation](local-output-volume-validation.md).

Workflow 47090909206 signed and published the [immutable release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-6f7dd3ecca2dca3fba6c4ea1cc6d6eedff86f57f), including manifest and signature. Archive: 20,309,291 bytes, SHA-256 `265b248fe7652b5a84e9f3cbc296eac48e640c0b0a6a131ba65f0668b5568247`. The existing public selector independently selected this exact signed commit, release and sequence with `public: visible`; only channel metadata was downloaded. The workflow also finished successfully, confirming `public: visible` at 11:06:42 UTC. Physical installation, local ALSA writes, fixed-input setup and hardware acceptance remain unobserved. This bookkeeping stays local for the next authorized source update and does not require another OTA.

On 3 December 2026 the owner requested a volume hotfix: every TuneBox volume/mute control must affect only its own amplifier, including in the Squeezelite group. They explicitly rejected disabling those controls when MA/local-player information is missing. Read-only diagnostics identified the local PCM endpoint separately from the selected/default group and confirmed the independent HAT Digital Volume integer control. The candidate adds a local master-volume lane and quiet fixed-input handover; MA retains music, queue and group control. See [scope and deliberate root-manager update plan](local-output-volume.md). No live hardware write or MA configuration change has occurred. The previous READY approval did not cover this candidate. On 3 December 2026 the owner separately authorized it with “Pushen maar”. This covers the review branch, configured CI and scope fixes, merge and signed preview publication after all checks pass. It does not confirm physical acceptance or authorize direct hardware experiments.

## GUI 3.27.0 READY — published

Published on 2 December 2026 through PR #52, main `f5e985dd834b3ea476c393e2172eee1a9d14fa4d`, source tree `f3f0df64362af808e7419e4d5fd3eaf8ff0e3df1` (identical to reviewed head `d1ea2ba08fafeb450268a42aa9fabc4fe45038eb`). All eleven review Verify jobs passed in 46978631828, followed by all eleven main jobs in 46979550908. Signed preview 46980341631 passed, with all publication steps executed and the public channel selecting this exact commit with `public: visible` at 22:00:48 UTC. [Immutable release](https://github.com/ducasebas/daw-one-music-interface/releases/tag/ota-preview-f5e985dd834b3ea476c393e2172eee1a9d14fa4d).

CI passed 647 JavaScript and 139 Python cases on Node 22/24, 317 Chromium cases, 16 production/offline cases and 12 WebKit cases. Production audit found no vulnerabilities. The archive is 20,292,058 bytes, SHA-256 `1dba86ad89ce5f2480d00246928795731ab43a2f3d0cdafae1e45a7692f3164f`; public manifest and signature are present. The configured signing/channel verification was used; no additional full archive download was required.

The integrated candidate preserves 3.26.1 Bluetooth, safe volume drag, GPU, backlight restoration and calm installation. The installed-3.26 regression confirms updater-only host maintenance. Initial integration checks caught stale release/restart test expectations and a missing volume-repeat ref; the corrected complete pipeline is the result above. Physical installation, TuneBox/Rivo continuity and wake wiring have not been observed. This post-publication bookkeeping remains local for the next authorized source update; it does not need another OTA.

On 3 December 2026 the owner confirmed that READY installed successfully and that the update flow is smooth. This confirms installation/progress only. Volume in the native Squeezelite group still fails the intended contract; a new local-only hotfix is requested, with diagnostic player mapping pending. TuneBox must never set another room/group volume or fall back to another player. The external digital endpoint uses a hardware amplifier for loudness; its fixed-output configuration is to be checked separately. No new OTA publication approval is implied.

## GUI 3.27.0 READY — publication approved

On 2 December 2026 the owner approved the reviewed device-readiness update with “Push maar”. Scope: shared preparation for install/restart/shutdown, original-room command binding, pending feedback, queue/room header activity, explicit continuation of a retained local queue, runtime-file checks and the pending button settings. This authorizes the review branch, configured CI and in-scope corrections, merge and signed preview after every required job passes. It does not authorize hardware experiments or establish physical acceptance.

Before publication, the candidate was integrated onto the newer main 3.26.1 (`1beac191398119cd9d2160393bbfb784fd675c75`), preserving its Bluetooth fixes, safe drag limit, GPU choice, 900 MHz install cap, three-second settle steps and low-priority storage work. It must pass the installed-3.26 light-update-path regression. Version `2026.12.02-ready.1`, cache 98; [scope](device-readiness.md) and [validation](device-readiness-validation.md).

## GUI 3.26.1 TUNE (hotfix) — prepared, not pushed

The scope is in [hotfix-3-26-1.md](hotfix-3-26-1.md):
- the volume fallback uses the selected player from Music Assistant's player list;
- Bluetooth cover art via Music Assistant, "Playing from" and only the controls that work;
- no stale update offer after a restart;
- skin colours for the busy notice and the volume limit;
- a faint brand, tap-to-show header and calmer motion.

It takes the light path.

### Approval

On 2 December 2026 the owner answered "ja" to pushing the volume hotfix and asked for the listed fixes to be added first ("… daarna pushen"; "ja optie 1" for cover art via Music Assistant). The cursor fix is not included: it waits for the device read-out. The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.26.0 TUNE — published and installed

- **Merges.**
  - PR #48 merged as `321881d`. Its two red Chromium shards were then fixed in tests on `main`, together with sharding CI over 8 runners; app code is unchanged.
  - PR #49 merged as `8facf2152b3320016d4d65fe517fe88a4b594558` (the last test fix). CI on `8facf21` passed in full.
- **Publication.**
  - The publish job signed it and created release `ota-preview-8facf21…`, which is non-draft and has all three assets.
  - The channel check failed because of a GitHub incident from about 16:55 UTC (database-related; Actions, webhooks and lists were delayed). The release list did not include the release until 18:13 UTC.
  - Then the channel selected `2026.12.02-tune.1`, commit `8facf21`, with no failed candidates (checked independently from this session).
  - PR #50, a docs-only republish, was closed unmerged, so devices are not offered a second build.
- **Installed.** The owner reported 3.26.0 installed on 2 December 2026 ("installeren is gelukt"). It was a deliberate system update. The local volume control was still missing; see 3.26.1.

### Owner's instructions so far

- The owner listed the wishes on 2 December 2026 and asked for one combined update ("voeg dit allemaal samen en maak 1 grote update!").
- Asked whether host-file changes should wait, the owner chose "Alles in één, zware route" (everything in one, the heavy route).

### Approval

On 2 December 2026 the owner approved with "push now!". The scope is in [update-3-26-0.md](update-3-26-0.md), including the deliberate system update the owner chose ("Alles in één, zware route").

The approval covers:
- the review branch;
- required CI and fixes within this scope;
- merge;
- signed preview publication after the full configured CI passes.

It authorizes no hardware experiment and no physical confirmation.

## GUI 3.25.0 RADIO — published

Merged via PR #47 as `db21ab8dd8f50f4e127a90b7c53ca4468d5473ac` on 2 December 2026, after all six PR CI jobs passed on head `bb9d972`. The publish workflow passed, including its channel check.

Verified independently from this session: the selector chooses commit `db21ab8` and release `2026.12.02-radio.7`, with no failed candidates. The owner first reported an immediate crash at an install attempt; the phase was not recorded. The owner then reported 3.25.0 installed successfully on 2 December 2026 ("hij is geinstalleerd succesvol").

### Approval

On 2 December 2026 the owner approved with "ja push" (yes, push). The scope is in [update-3-25-0.md](update-3-25-0.md): the screen dims to 5 % while the updater works, and the owner's brightness is restored afterwards, also after a restart or a power cut mid-install. The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.24.0 RADIO — published

Merged via PR #46 as `115924da8df388e9c1ce12b34da6d742999dbea8` on 2 December 2026, after all six PR CI jobs passed on head `56d1fe1`. The publish workflow passed, including its channel check.

Verified independently from this session: the selector chooses commit `115924d` and release `2026.12.02-radio.6`, with no failed candidates.

**The install.** It was installed on the owner's Pi on 2 December 2026 at 12:08:
- the CPU was capped by hand at 900 MHz, the screen was at rest and music was paused, on the Apple 90 W supply;
- the installed updater ran `checking`, `downloading` (2 s), `verifying`, `preparing` with `"runtime":"reused"`, then maintenance step `tools`, and reported `installed` at 12:08:38.

The log showed 3.23.0 (`e9d7d63`) as the current release at 11:53. 3.23.0 had therefore been installed earlier that morning, after the reset at 11:07; how exactly is not recorded.

### Approval

On 2 December 2026 the owner approved with "ja push" (yes, push). The scope is in [update-3-24-0.md](update-3-24-0.md): installs in calm steps (a 900 MHz cap, pauses between heavy steps, low-priority extraction, and a settle wait after pausing music). It includes the hardware note on the 2 December resets. The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.23.0 RADIO — published

Merged via PR #45 as `e9d7d6306d28740c67c29ded27b406441932ab07` on 2 December 2026, after all six PR CI jobs passed on head `11478da`. The publish workflow passed, including its channel check.

Verified independently from this session: the selector chooses commit `e9d7d63` and release `2026.12.02-radio.5`, with no failed candidates. Not yet installed on the owner's Pi.

### Approval

On 2 December 2026 the owner approved with "yes". The scope is in [update-3-23-0.md](update-3-23-0.md):
- the cold-boot screen hold of 15 minutes, with the rest and screen-off timers counting from its end;
- an animation for songs added by keep playing or track radio.

The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.22.0 RADIO — published

Merged via PR #44 as `69e0e1aa24b49d8799db8b39b1bd5a6cf54a2901` on 1 December 2026, after all six PR CI jobs passed on head `7d080f5`. The publish workflow passed, including its channel check.

Verified independently from this session: the selector chooses commit `69e0e1a` and release `2026.12.01-radio.4`, with no failed candidates. The anonymous release list showed it. The owner reported a successful install on 2 December 2026 ("Installatie is gelukt").

### Approval

On 1 December 2026 the owner approved with "Ja push en publiceer alles" (yes, push and publish everything), and added: "Pincode mag ook uit vier cijfers bestaan, dat kiest de user" (the PIN may also be four digits; the user chooses).

The scope is in [update-3-22-0.md](update-3-22-0.md):
- the queue badge;
- the track radio loading animation;
- the live brightness slider;
- restart and screen off in the power dialog;
- a PIN of 4 to 6 digits;
- the amplifier level guard from [hotfix-3-21-2.md](hotfix-3-21-2.md).

The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.21.1 RADIO (hotfix) — published

3.21.1 was merged via PR #43 as `489ccf352d85c00bf7b4410e9085ce546e36b904` on 1 December 2026, after all six PR CI jobs passed on head `89f071f`. The publish workflow passed. Not installed on the owner's Pi before 3.22.0.



### Approval

On 1 December 2026 the owner approved with "oke push daarna maar" (okay, push it afterwards).

The scope is in [hotfix-3-21-1.md](hotfix-3-21-1.md): TuneBox lifts its own automatic local pause once Music Assistant is back.

The push also carries notes that were waiting:
- the physical button plan ([physical-button-plan.md](physical-button-plan.md));
- the hardware notes on the 1 December resets.

The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.21.0 RADIO — published

Merged via PR #42 as `ccb419a72208e1fc82c2abaef873b776e663ca51` on 1 December 2026, after all six PR CI jobs passed on head `97f6133`. The publish workflow passed, including its channel check, with no warning about the anonymous list lagging.

Verified independently from this session: the selector chooses commit `ccb419a` and release `2026.12.01-radio.1`, with no failed candidates.

**Installs.**
- Two attempts on the old 8 GB card (16:41 and 16:53) hung in `verifying`, and the watchdog reset the Pi; it stayed on 3.20.0.
- After the owner cloned the system to a new 128 GB card, the install at 18:01 succeeded: `verifying` 5 s, `"runtime":"reused"`, tools `unchanged`, `installed` at 18:01:20, on the Apple 90 W supply. The owner confirmed that track radio works.

### Approval

On 1 December 2026 the owner approved with "oke push maar" (okay, go ahead and push). The scope is in [update-3-21-0.md](update-3-21-0.md):
- the PCM measurement suspended on the device after the power-on reset that afternoon;
- track radio as a mode that keeps the current song and fills the queue;
- album stories from Wikipedia, with artists staying with Music Assistant;
- the record of the 3.20.0 install, and the light-path fixture now 3.20.0.

The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment, and no re-enabling of the measurement.

## GUI 3.20.0 ONE — published

Merged via PR #41 as `e6bb20fb5cc4e6297778b5f40a59d0bd2dbcd412` on 1 December 2026, after all six PR CI jobs passed on head `cb17b84`.

The publish workflow passed, including its channel check. That check now runs with the authenticated list as a hard check, and it raised no warning about the anonymous list lagging.

Verified independently from this session: the selector chooses commit `e6bb20f` and release `2026.12.01-one.1`, with no failed candidates. Installed on the owner's Pi on 1 December 2026; the owner reported a clean install. On the real Music Assistant the cover's back showed no stories for well-known albums: Music Assistant had no album or artist descriptions.

### Approval

On 1 December 2026 the owner approved with "2 en 3 fixen daarna pushen" (fix 2 and 3, then push). That refers to two open points:
- **2:** the group pause confirmation before an install was easy to miss;
- **3:** the channel check failed on the lagging anonymous release list.

The scope is in [update-3-20-0.md](update-3-20-0.md):
- the cover flip with album facts;
- the keyboard over the blurred cover;
- radio staying lit;
- stronger motion;
- the video icon;
- those two fixes.

The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.19.2 MOTION (hotfix) — published

Merged via PR #40 as `29fd28838c8c06156b5d140bbd9157fa49db115c` on 1 December 2026, after all six PR CI jobs passed on head `dfc1524`.

The signed release was published, but the workflow's final step failed: "Verify public channel selects this signed release". This is the same symptom as 3.18.1, where GitHub's anonymous release listing lagged behind.

Verified independently from this session:
- with an authenticated listing, the selector chooses commit `29fd288` and release `2026.12.01-motion.3`, with no failed candidates;
- the archive hash matches the signed manifest.

Open: the lag in the anonymous listing, and a longer retry window in that check. Installed on the owner's Pi on 1 December 2026 at 00:30 (old card), through the light path. The Pi saw the release about an hour after publication.

### Approval

On 1 December 2026 the owner approved with "ja push maar" (go ahead and push). The scope is in [hotfix-3-19-2.md](hotfix-3-19-2.md): powering off needs a 1.5 s hold. The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.19.1 MOTION (hotfix) — published

Merged via PR #39 as `75c31c845273b9f0cf28f9f8fb3942f1aac6d1fb` on 30 November 2026, after all six PR CI jobs passed on head `650965a`. The publish workflow passed, including its channel check. Verified independently from this session:
- the selector chooses commit `75c31c8` and release `2026.11.30-motion.2`, with no failed candidates;
- the archive hash matches the signed manifest.

Installed on the owner's Pi on 30 November 2026 at 23:59 (old card), through the light path with the updater's own gentle settings. An earlier attempt at 23:30, with group music playing, never started an install, and the Pi was then shut down cleanly; the source of that shutdown is not established.

### Approval

On 30 November 2026 the owner approved with "ja push maar" (go ahead and push). The scope is in [hotfix-3-19-1.md](hotfix-3-19-1.md): main volume and mute stay local with a sync group selected. The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.19.0 MOTION — published

Merged via PR #38 as `6bace26e49237ef1fb77df28c03a16d335e7231c` on 30 November 2026. All six PR CI jobs passed on head `731f1ec`. The first CI round failed on dialog and page animations, and that commit fixed it. The publish workflow passed, including its public channel check.

Verified independently from this session:
- the selector chooses commit `6bace26` and release `2026.11.30-motion.1`, with no failed candidates;
- the archive hash matches the signed manifest.

Installed on the owner's Pi on 30 November 2026 at 17:27 (old card), through the light path in about 2.5 minutes.

### Approval

On 30 November 2026 the owner approved with "ja push maar als de tests klaar zijn" (push once the tests are done). The scope is in [update-3-19-0.md](update-3-19-0.md):
- volume and mute always control this box;
- a song radio highlight;
- an icon-only visualizer switch;
- Spotify sharing with a QR code, a preview and the owner's message;
- animations, which can be switched off;
- gentle installs by default (small writeback, an early CPU cap and stale-slot cleanup).

It includes 3.18.1. The approval covers the review branch, required CI, merge and signed preview publication. It authorizes no hardware experiment.

## GUI 3.18.1 INSIGHT (hotfix) — published

Merged via PR #37 as `d9cade67b6a70a4dbd9a23515d968c5c9399cc11` on 30 November 2026, after all six PR CI jobs passed on head `a71c81b`. Verify on `main` passed. The signed release `ota-preview-d9cade6…` was published, but the workflow's last step ("Verify public channel selects this signed release") failed, and failed again on its one re-run. That step reads the public channel without authentication from the runner. It hides which candidate failed, and every earlier publication passed it.

Verified independently from this session:
- the shared selector (`selectRelease`), with an authenticated listing, selects commit `d9cade6` and release `2026.11.30-insight.2`. The signature is checked against the unchanged project key, with no failed candidates;
- the archive hash matches the signed manifest (`91822d4c…`);
- there are no `deploy/` changes since 3.18.0, so the planner result (`update-tools` from 3.17.5) is unchanged.

Open: the cause of the red channel-check step in CI. Not observed: installation on the Pi.

### Approval

On 30 November 2026 the owner approved with "ja werkt! ja push" (it works, yes push). The scope is in [hotfix-3-18-1.md](hotfix-3-18-1.md): after a new boot, the backend restores the local amplifier from a pause or lowered local volume left by the previous boot. It builds on the published, not yet installed 3.18.0. The approval covers the review branch, required CI, merge and signed preview publication; it authorizes no hardware experiment.

## GUI 3.18.0 INSIGHT — published

Merged via PR #36 as `53a7d21e240cecc7ec8746f1505c48fc92c0f43d` on 30 November 2026, after all six PR CI jobs passed on head `45b13af`. The signed preview followed Verify on `main`.

Verified independently from this session:
- `checkChannel` selects commit `53a7d21` and release `2026.11.30-insight.1`, with the signature checked against the unchanged project key;
- the archive hash matches the manifest;
- `release-bundle verify` confirms 455 files;
- the installed planner run on the published archive against the published 3.17.5 gives `update-tools` (`update.mjs`, `verify-tree.mjs`).

Installed on the owner's Pi on 30 November 2026 at 16:11 (old card), through the light path; see the hardware notes.

### Approval


On 30 November 2026 the owner approved with "ja push maar als de tests klaar zijn" (push once the tests are done). The scope is in [update-3-18-0.md](update-3-18-0.md):
- an unexpected-restart notice with its reason;
- the SD card and storage in Sensors;
- a fresh-install guide;
- Now Playing in every rest view (optional);
- device temperature icons;
- the wide Telemetry widget.

It includes 3.17.6–3.17.8. The installed planner, run on a built bundle against the published 3.17.5, gives `update-tools` (`update.mjs`, `verify-tree.mjs`). Local results:
- JavaScript: 576 tests pass;
- Python: 139 tests pass;
- Chromium: 286 tests passed in the full run, and 2 more pass after updating them for intended changes (the shelf now has 8 widgets; the black rest view shows the dimmed Now Playing line);
- production/offline: 16 cases pass.

The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation.

## GUI 3.17.8 CALM — published

Merged via PR #35 as `ec8c39439505911a8ddad738f15a4d3d37e1b121` on 29 November 2026, after all six PR CI jobs passed on head `238f935`. The signed preview followed Verify on `main`.

Verified independently from this session:
- `checkChannel` selects commit `ec8c394` and release `2026.11.29-calm.1`, with the signature checked against the unchanged project key;
- the archive hash matches the manifest;
- `release-bundle verify` confirms 451 files;
- the installed planner run on the published archive against the published 3.17.5 gives `update-tools` (`update.mjs`, `verify-tree.mjs`).

Not observed: installation on the Pi. The first install runs 3.17.5's updater; the owner applies a manual CPU cap for it.

### Approval


On 29 November 2026 the owner answered "Ja" to "Mag ik 3.17.8 pushen en publiceren?", after choosing the software measure ("Ja voer 4 door"). The scope is in [hotfix-3-17-8.md](hotfix-3-17-8.md): cap the CPU clock at 1.0 GHz from the preparing phase until after the kiosk restart, restoring it on any exit; it includes 3.17.6 and 3.17.7.

Local results:
- JavaScript: 569 tests pass;
- Python: 139 tests pass;
- production/offline: 16 cases pass;
- the installed planner run on a built bundle against the published 3.17.5 gives `update-tools` (`update.mjs`, `verify-tree.mjs`);
- the staged updater passes `check-imports`.

The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation.

## GUI 3.17.7 LIGHT — published

Merged via PR #34 as `593c32f3969269f6adaf0a1fb8907c731b2f31fd` on 29 November 2026, after all six PR CI jobs passed on head `db56d41`. The signed preview followed Verify on `main`.

Verified independently from this session:
- `checkChannel` selects commit `593c32f` and release `2026.11.29-light.1`, with the signature checked against the unchanged project key;
- the archive hash matches the manifest;
- `release-bundle verify` confirms 450 files;
- the installed planner run on the published archive against the published 3.17.5 gives `update-tools` (`update.mjs`, `verify-tree.mjs`).

Not observed: installation on the Pi. The first install still runs 3.17.5's `npm ci` path.

### Approval


On 29 November 2026 the owner answered "Ja" to "Mag ik 3.17.7 pushen en publiceren?". The scope is in [hotfix-3-17-7.md](hotfix-3-17-7.md): reuse an unchanged, intact `node_modules` as hard links instead of `npm ci`, with the remaining steps under `nice`; it includes all of 3.17.6.

Local results:
- JavaScript: 568 tests pass;
- Python: 139 tests pass;
- production/offline: 16 cases pass;
- the full Chromium suite was not re-run locally; since the tested 3.17.6 only updater code and labels changed, and CI runs it in full;
- the installed planner run on a built bundle against the published 3.17.5 gives `update-tools` (`update.mjs`, `verify-tree.mjs`);
- `package-lock.json` is unchanged from 3.17.5;
- a real `cp -al` reuse linked 701 files in 34 ms.

The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation.

## GUI 3.17.6 TIDY — published

Merged via PR #33 as `7a5fa15f0601e2d8f136f55c954651164af12f93` on 29 November 2026. The first CI run failed `gui2.spec.js:143`: `content-visibility` on music list rows made fixed 1280×400 pages report an overflow. Within scope, the fix limits it to wall settings sections (`0d09ff5`), after which all six PR CI jobs passed. The signed preview publication (sequence 46288851614) followed Verify on `main`.

Verified independently from this session:
- `checkChannel` selects commit `7a5fa15` and release `2026.11.29-tidy.1`, with the signature checked against the unchanged project key;
- the archive hash matches the manifest;
- `release-bundle verify` confirms 449 files;
- `deploy/kiosk.sh` still contains `--disable-gpu`; the GPU is changed only in the device's carried copy;
- the installed planner run on the published archive against the published 3.17.5 gives `update-tools`, with only `update.mjs` and `verify-tree.mjs` changed.

Not observed: installation on the Pi, GPU behaviour on the device, or scrolling on the real touchscreen.

### Approval


On 29 November 2026 the owner approved with "Ja push maar als de tests klaar zijn" (push once the tests are done), after the candidate and its plan were presented. The scope is in [update-3-17-6.md](update-3-17-6.md):
- larger header and pull tab;
- song radio in the footer;
- six settings tiles;
- a clean default Now Playing, with the widget look as a choice under Skins and large skin previews;
- full search results with filters;
- self-clearing notifications;
- power notices only below 90 W;
- scroll calming;
- the updater keeps only the current and previous slot and deletes the archive;
- the GPU re-enabled in the device's carried `kiosk.sh` (light path, reversible).

The installed planner, run on a built bundle against the published 3.17.5, gives `update-tools`, with only `deploy/ota/update.mjs` and `deploy/ota/verify-tree.mjs` changed.

Local results:
- JavaScript: 566 tests pass;
- Python: 139 tests pass;
- Chromium: 281 tests passed in the full run; 4 others failed only on the old tile names or count and pass after their tests were updated;
- production/offline: 16 cases pass, after the tile name was updated in 2 tests.

The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation.

## GUI 3.17.5 RESTART FIX — published

Merged via PR #32 as `e931b5d24f14a556a77cb69cfa348b4048e6803b` on 29 November 2026, after all six PR CI jobs passed on head `7da17bf`. The signed preview publication (sequence 46252930516) followed Verify on `main`.

Verified independently from this session:
- `checkChannel` selects commit `e931b5d` and release `2026.11.29-restart-fix.1`, with the signature checked against the unchanged project key;
- the archive hash matches the manifest;
- `release-bundle verify` confirms 448 files;
- the installed planner run on the published archive against the published 3.17.4 gives `update-tools`, with only `appliance.mjs` and `post-update.mjs` changed.

Installed on the Pi on 29 November 2026; this comes from the owner's read-only output:
- `applianceUpdates` was set back to `true` first;
- attempt 1 (13:36) ran the 3.17.4 code in memory: it refreshed the updater files and stopped with the expected `Invalid restart candidate`;
- attempt 2 (15:39) ran the fixed updater: maintenance went checking → tools → complete, then installing → restarting → checking-health → `installed` at 15:40:05;
- `/opt/daw-one` points to the `e931b5d` slot.

Before that, three attempts on 28 and 29 November (23:03, 12:05 and 12:20) ended in a hard reset within about a minute of the install's `npm ci`. After the 12:05 reset the bootloader `rsts` read `0x00001020` (byte-swapped `20100000`). This compares with `0x00001000` after a plain power-on that morning. A watchdog-path reset after a kernel hang or panic (`kernel.panic=5`) fits, but this reading of the flags is not certain.

The SD card is an 8 GB card from August 2018 (manfid `0x02`/`TM`, name `SA08G`, no A1/A2 rating, 85 % full). It is suspected but not proven; the owner is replacing it. Attempt 1 ran with `vm.dirty_background_bytes=4194304` and `vm.dirty_bytes=16777216` set temporarily, until the next reboot.

### Approval


On 29 November 2026 the owner approved with "Ja, push maar als de tests klaar zijn" (push once the tests have finished), after this session presented the candidate. The scope is in [hotfix-3-17-5.md](hotfix-3-17-5.md): the restart step reads the full release manifest, schedules a restart only after a real tool refresh, and never abandons a verified install when scheduling fails; the real `maintainAppliance` route is now tested.

Local results:
- JavaScript: 559 tests pass;
- Python: 139 tests pass;
- the full-size manifest test fails on 3.17.4's code and passes now;
- the installed planner run on the built bundle against the published 3.17.4 archive gives `update-tools`, with only `deploy/ota/appliance.mjs` and `deploy/ota/post-update.mjs` changed;
- the staged updater passes `check-imports`;
- Chromium: 283 tests pass;
- production/offline: 16 cases pass.

The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation.

## GUI 3.17.4 PRESS — published

Merged via PR #31 as `c3f4b6fbfaa397c1564bd9f175542ba3afacbd08` on 29 November 2026, after all six PR CI jobs passed on head `27168e4`. The signed preview publication (sequence 46247015089) followed Verify on `main`.

Verified independently from this session:
- `checkChannel` selects commit `c3f4b6f` and release `2026.11.28-press.1`, with the signature checked against the unchanged project key;
- the archive hash matches the manifest;
- `release-bundle verify` confirms 447 files with cache v77;
- the installed planner gives `none` against the published 3.17.3 archive.

Installed on the Pi on 29 November 2026; this comes from the owner's read-only output:
- the first attempt ran with appliance updates on: its update-tools refresh completed, then the run stopped with `Invalid restart candidate`;
- the owner set `applianceUpdates=false`;
- the second run went through installing, restarting and checking-health to `installed` at 10:46:58, with no reset, about 1.5 minutes after download;
- `/opt/daw-one` points to the `c3f4b6f` slot, `status.json` reports `up-to-date` on `2026.11.28-press.1`, and `daw-one.service` is active.

Not observed: how it feels on the touchscreen.

### Approval


On 29 November 2026 the owner answered "Ja" to the question whether 3.17.4 could be pushed and published, after the full local run (283 Chromium, 16 production/offline, 556 JavaScript, 139 Python). The scope is in [update-3-17-4.md](update-3-17-4.md): visible press feedback on every button, frontend only. The installed planner gives `none`.

The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation.

## GUI 3.17.3 SAFE TOOLS — published

Merged via PR #30 as `b6e050ee790b6432af5e77f7e6feb3b1ca816ca8` on 28 November 2026, after all six PR CI jobs passed on head `4afd8f2`. Verify on `main` (run 46175609227) passed. Publish signed preview (run 46176358884) passed.

Verified independently from this session:
- `checkChannel` selects commit `b6e050e` and release `2026.11.28-safe-tools.1`, with the signature checked against the unchanged project key;
- the archive hash matches the manifest;
- `release-bundle verify` confirms 445 files with cache v76;
- the installed planner, run on the published 3.17.3 archive against the signed 3.17.1 archive, gives `update-tools`; only `deploy/ota/update.mjs` and `deploy/ota/verify-tree.mjs` change, and the update screen is not refreshed.

Correction (29 November 2026): 3.17.3 was **not** installed. On 28 November the owner reported that TuneBox runs well and stably. The owner's updater journal of 29 November shows what happened instead:
- the 3.17.3 install started at 23:03 and reached `preparing`;
- its `npm ci` finished at 23:03:42, then the journal stops;
- the Pi booted again at 23:10, with 3.17.1 (`cb64fc3`) still active.

That is another reset during an update, outside system maintenance. What ran stably was 3.17.1.

29 November, installing 3.17.4 from 3.17.1 with appliance updates on: the update-tools refresh completed (`tools`, then `complete`, with no reset). The run then stopped with `Invalid restart candidate`. `scheduleReboot` in `post-update.mjs` reads `release-manifest.json` through a 4 KB-capped reader, but the manifest is about 63 KB, so every appliance-enabled install fails there (latent since 3.16.6; the maintenance tests pass `paths`, which skips this call). The owner then set `applianceUpdates=false` with sudo, as a temporary workaround.

### Approval


On 28 November 2026 the owner asked for and approved this update in one message: “Ja bouw de veilige updater .3. Push daarna”. The scope is in [hotfix-3-17-3.md](hotfix-3-17-3.md). It keeps the 3.17.2 durability protections (`sync` and repair of files emptied by a power cut), but delivers them through the light update-tools refresh. The 3.17.2 install on the owner's Pi had triggered full system maintenance and reset during its network step.

Local results before the push:
- JavaScript: 551 tests pass;
- Python: 139 tests pass;
- production/offline: 16 cases pass;
- the installed planner run on the built 3.17.3 bundle against the signed 3.17.1 archive gives `update-tools`, with only `deploy/ota/update.mjs` and `deploy/ota/verify-tree.mjs` changed;
- the same planner on the 3.17.1 and 3.17.2 archives gives `system`;
- the staged updater passes `check-imports`;
- a real `npm ci --omit=dev` tree reports no runtime problems.

The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation. The owner must not run `update-appliance.sh` by hand.

## GUI 3.17.2 DURABLE UPDATE — published

Merged via PR #29 as `5ba506c7d7c427f1fbd7784cdaa2260e0cfd9142` on 28 November 2026 after all six PR CI jobs passed on head `b5be3eb`. Verify on `main` (run 46168843946) passed. Publish signed preview (run 46169591323) passed, including its channel check.

Verified independently from this session:
- the signature verifies with the unchanged project key;
- the manifest names commit `5ba506c`, release `2026.11.28-durable.1` and label "GUI 3.17.2 · DURABLE UPDATE", and the archive hash matches;
- `release-bundle verify` confirms 446 files with cache v75, including `runtime-integrity.mjs`, `repair-runtime.mjs` and the `runtime-integrity.conf` drop-in in `install-ota.sh`;
- `checkChannel` selects this release.

Not observed: Pi installation, the host refresh that activates the check before every start, and a real power cut.

### Approval

The owner approved publication on 28 November 2026 with “push maar”, after the full local run (282 Chromium, 16 production/offline, 550 JavaScript, 139 Python). The scope is in [hotfix-3-17-2.md](hotfix-3-17-2.md): `sync` before activation and before `installed`, plus a check before every app start that repairs `node_modules` and `deployment-ota.json` left empty by a power cut, or starts an intact previous release. It is built on main `cb64fc3` (GUI 3.17.1 PD UPGRADE).

Context the owner reported the same day:
- the 3.17.1 slot was repaired by hand over SSH after a power loss;
- PD reached 100 W again after physical checks of the charger and cable.

The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation.

## GUI 3.17.0 FLOW — publication approved

On 26 November 2026, after reviewing the completed local FLOW candidate and test report, the owner requested a transparent, larger and more spacious header and then explicitly authorized publication: “Daarna pushen”. This covers the scoped header refinement, review branch, full configured GitHub CI and fixes within FLOW scope, merge and signed preview publication once all configured checks pass. See [scope](update-flow.md) and [validation](update-flow-validation.md). Native higher sample rates remain in the separate driver queue. No live hardware experiment, gain change or physical acceptance is authorized or implied.

## GUI 3.16.6 UPDATES — published

Published on 25 November 2026 through PR #27, merged as `6ecd80f3ad5d511ba501863443532bd6b834929f`. All six review Verify jobs passed on `940dda19d29f4ad1987c95c9be1a0d2bc84dcd42` (45697726922), then all six main jobs passed (45699167113). Source tree `9ef01f801f2fc04454a7f028d1e4c92f9ad67554` is unchanged by the merge. Signed preview 45700442947 succeeded, including the public-channel check selecting this commit and `2026.11.25-updates.1`. Immutable tag `ota-preview-6ecd80f3ad5d511ba501863443532bd6b834929f`, cache 73. The archive is 20,150,931 bytes with SHA-256 `d7efe4d6af10fc7ddbc6e0d34c371a61d2763efefe417d5f926fcd7711f2098e`; manifest and signature assets are also published.

The configured verification/signing/channel pipeline passed without an additional independent archive download. Physical Pi acceptance and restoration of the temporary applianceUpdates opt-out remain unconfirmed. The earlier reset cause remains unresolved. Publication evidence is also in [PR #27](https://github.com/ducasebas/daw-one-music-interface/pull/27). This bookkeeping is retained locally for the next authorized source update; no extra OTA is needed solely for the record.

## GUI 3.16.6 UPDATES — publication approved

Local prevention candidate on `codex/3.16.6-update-maintenance`, based on published `a7700b5e9eb2ce25d73bba867fa957d0a5d3d20e`. Scope: [conditional system maintenance, minimal updater repair and Music Assistant disconnection hotfix](update-3-16-6.md); evidence: [validation](update-3-16-6-validation.md). On 25 November 2026, after the completed candidate and its local validation were presented, the owner approved publication with “Oké push maar”. This authorizes this review branch, full configured GitHub CI and in-scope corrections, merge and signed preview publication. It does not authorize live hardware experiments or establish the earlier reset cause. The prepared application code is local commit `b80f573e7a133a7c536e8a4c52e2779c5b6743c5`; review and publication records are above. The successful 3.16.5 GUI-only recovery is an observation, not proof of a watchdog or power root cause. The candidate does not automatically raise normal amplifier gains or remove the observed -9 dB attenuation. On Music Assistant disconnection, its existing local standby command temporarily mutes only the local amplifier; a simpler message offers a connection test, with explicit resume after recovery.

## GUI 3.16.5 ROOMS — published

Published on 25 November 2026 through PR #26, merged as `a7700b5e9eb2ce25d73bba867fa957d0a5d3d20e`. All six review Verify jobs passed on `11695fc2ae670f06f6acda3fb5a9b42d2b6886a9` (45492486597), followed by all six main jobs (45566163055). Signed preview run 45567217715 completed successfully on attempt 2, including the public-channel check selecting this commit and release `2026.11.24-selection.1`. Cache 72; immutable tag `ota-preview-a7700b5e9eb2ce25d73bba867fa957d0a5d3d20e`.

The first publication attempt uploaded the signed assets successfully, then received HTTP 403 when reading the public release inventory. A failed-job retry on the unchanged tested source completed the channel verification. The public manifest names GUI 3.16.5 ROOMS, a 20,129,555-byte archive and SHA-256 `37ffcaee76b1a817cf1585290d08bfede3463bac971061f2382ddb2c32ce70d2`.

On 25 November a normal Pi installation was interrupted during host maintenance before app activation; the next boot still ran 3.16.4. The system watchdog was configured for three minutes, but bootstatus 0 did not establish a watchdog reset and the retained step trace was from 24 November. A locally tested recovery route temporarily disables optional host maintenance only when the staged and current host payloads match and current helper inventories verify. It preserves the normal signed OTA, idle gates, app health check and rollback. The owner subsequently reported that the update succeeded. Final API readback, restoration of the original maintenance setting and TuneBox/Rivo acceptance remain pending. The reset cause remains unresolved. This post-publication record is retained locally for the next authorized source update; it does not require another OTA.

## GUI 3.16.5 ROOMS — publication approved

On 24 November 2026, after the completed selection/footer correction and its local validation were presented, the owner authorized publication with “Push maar”. This approval covers the review branch, full configured CI and in-scope fixes, merge and signed preview publication. It does not authorize live hardware experiments or certify the earlier spontaneous reboot cause. Scope: [selection and footer correction](hotfix-3-16-5.md); evidence: [validation](hotfix-3-16-5-validation.md).

The reviewed local change preserves room choice across app/OTA restarts within one kernel boot, defaults to the known local endpoint on a new Pi boot and removes the separate footer pending ring. Local results are 498 JavaScript checks, 260 Chromium, 14 WebKit and 16 production/offline cases, with a clear production audit. GitHub CI and signed publication subsequently passed as recorded above.

## GUI 3.16.4 INTEGRITY — published

Merged through PR #25 as `69222be1c4f5df732e5910664412f6785cd324d4` after all six review Verify jobs passed on `179d32b54444fc6905d05c1be443b6de462e59e9` (45455224023). All six main jobs passed (45456932650). Signed preview 45458392691 succeeded, including its public-channel check. Release `2026.11.24-integrity.1`, cache 71, tag `ota-preview-69222be1c4f5df732e5910664412f6785cd324d4`.

The final source retains the complete 3.16.3 work, installed-file checks, guarded startup/stop/recovery and the CI-discovered settings-save correction. Checks include 486 JavaScript, 137 Python, 258 Chromium, 16 offline and 12 WebKit tests. The public signature, unchanged project key, full 430-file inventory, 15 changed packaged source files, frontend revision/cache and channel selection were additionally verified. Archive SHA-256 `27d024872f218dbcc7216c95f3e80a633ee7afacfce2692bd2b8a0d3e722f702`. The splash is unchanged. Evidence is in [PR #25](https://github.com/ducasebas/daw-one-music-interface/pull/25).

Device API readbacks confirm recovery of the earlier display service, live lux, automatic brightness and activity wake. The owner subsequently supplied `/api/health` confirming GUI 3.16.4, release `2026.11.24-integrity.1` and deployment commit `69222be1c4f5df732e5910664412f6785cd324d4`. The updater completed with `Result=success`, `ExecMainStatus=0` and `ActiveState=inactive`; boot time stayed 20:59:21 CET. Temporary opt-in step logging showed host maintenance progressing beyond display reload through the manager and power installers. The original unexpected reboot cause remains unconfirmed. The logging added per-step durable writes and changed timing, so success with logging is not proof of a root-cause correction. All features and physical power stability are not certified by this installation result. After publication, the owner said the additional independent check was unnecessary; it had already completed. This bookkeeping is retained for the next authorized source update, without publishing another OTA only for a record change.

## GUI 3.16.4 INTEGRITY — publication approved

On 24 November 2026 the owner requested implementation of an installed-file validation hotfix after the display controller was confirmed empty. After the completed candidate and 656 local checks were presented for publication approval, the owner requested publication with “Wat nu? Publiceren?”. This authorizes the 3.16.4 review branch, full configured CI and in-scope corrections, merge and signed preview publication after the checks pass. It does not authorize a live Pi installation, power experiment or hardware confirmation. Scope and results are in [the hotfix guide](hotfix-3-16-4.md) and [validation](hotfix-3-16-4-validation.md). Subsequent device readbacks confirm display and kiosk services active, backlight support, live lux and successful activity wake (`revealed: true`, brightness and target 34 at about 4.4 lux). The original reboot cause remains unconfirmed. The initial CI exposed a settings-save acknowledgement race, repaired within this approved candidate and covered by deterministic held-response checks; see the validation record.

## GUI 3.16.3 SAFE UPDATE — published

Merged through PR #24 as `df8dd7ccef2eff3d1a2e224e48de9fa14d036b43` after all six PR Verify jobs passed on `bd65bc79fcb956209aca5afcd97fc212cfb5f722` (run 45270949676). All six main Verify jobs passed in run 45272304785. Signed preview run 45273481100 passed, including public channel selection. The immutable release is `ota-preview-df8dd7ccef2eff3d1a2e224e48de9fa14d036b43`, GUI 3.16.3 · SAFE UPDATE / `2026.11.23-safe.1`, cache 70.

Independent verification confirms the unchanged project key, Ed25519 signature, archive SHA-256 `0e1ad3e6574ede3e30bf5af62a5272347a98e20063c998667962661549e45388`, full 426-file inventory, changed packaged source, frontend revision and cache. The owner's four splash files are byte-identical. The installed selector selects this commit and sequence 45273481100 from the real public inventory. Node fetch in the cloud runner could not retrieve the manifests; the independent selector check used the same real inventory through the GitHub connector and immutable downloads through curl. The publication workflow's own normal channel check also passed.

The public verification record is in [PR #24](https://github.com/ducasebas/daw-one-music-interface/pull/24). Pi installation, host-helper refresh and physical acceptance were not observed; amplifier readings remain deferred.

The owner explicitly approved the combined candidate on 23 November 2026 with “push wanneer klaar”, after the local interface, native audio, offline and WebKit checks. This covers the original SAFE UPDATE hotfix plus the requested header, widget chooser, local-frame/FFT and startup amendments, the review branch, full configured CI, in-scope fixes, merge and signed preview publication. Amplifier diagnosis stays deferred; no live hardware action is authorized by this release approval.

The owner approved on 23 November 2026 with “push maar”, and reported that searching for updates is greyed out. That fits a manager that is not running after the 3.16.2 update. The scope is in [hotfix-3-16-3.md](hotfix-3-16-3.md): staged manager install with an import check, a CI test for installed host trees, the updater time limit with immediate rollback, and an update page that keeps counting. The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation.

Additional owner-requested scope for the same 3.16.3 candidate on 23 November: a full-width header without movement of the visualizer, a scrollable widget chooser popup, local PCM presentation with bounded work and less startup contention. These amendments preserve the complete SAFE UPDATE hotfix on a separate Codex branch; [validation](hotfix-3-16-3-validation.md) distinguishes software checks from device acceptance. The owner deferred amplifier-output readings to the next session while TuneBox is off; see [the retained checks](hardware-next-session.md). No amplifier gain, headroom or power limit is changed.

## GUI 3.16.2 PLAY — published

Merged via PR #23 as `4ef3d3adc06d6f675a6cd7522c177db5df614e07` on 22 November 2026 after all six PR CI jobs passed on head `9bc8d46`. Three CI failures on earlier heads were fixed within scope:
- the compact header's menu icons went back to 32 px;
- the Pi 3 and GUI2 tests now follow `videoConfigured`, because the Video Artwork button is hidden without a video.

Verify on `main` (run 45065557290) passed. Publish signed preview (run 45066292410) passed, including its channel check.

Verified independently from this session:
- the signature verifies with the unchanged project key;
- the manifest names commit `4ef3d3a`, release `2026.11.22-play.1` and label "GUI 3.16.2 · PLAY", and the archive hash matches;
- `release-bundle verify` confirms 418 files with cache v69, including the SSH manager module;
- `checkChannel` selects this release.

Pi installation, the host refresh and the physical checks were not observed: drag and drop on the touch panel, hold to wake, crossfade on the owner's Music Assistant, and leaving multiroom after a reboot.

### Approval

The owner approved on 22 November 2026 with “Ja pushy maar”, after the summary of the local candidate. The scope is in [update-3-16-2.md](update-3-16-2.md): widget editor, overlay header, hold to wake, Keep playing button, crossfade, SSH switch, leaving multiroom after a reboot, the Pi throttle card and the small fixes. The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation.

## GUI 3.16.1 HOTFIX — published

Merged via PR #22 as `cb95139b8831eca819282a98c91607840e1dbded` on 22 November 2026 after all six PR CI jobs passed on head `64b503b`. The first head failed only in WebKit: the new screen-rest test used a Chromium-only touch API. It was rewritten with the portable touchscreen and still fails on the old code. The owner's 30 fps CPU request was added before the merge. Verify on `main` (run 45037394541) passed. Publish signed preview (run 45038125406) passed, including its channel check.

Verified independently from this session:
- the signature verifies with the unchanged project key;
- the manifest names commit `cb95139`, release `2026.11.22-hotfix.1` and label "GUI 3.16.1 · HOTFIX", and the archive hash matches;
- `release-bundle verify` confirms 413 files with cache v68; the bundle contains the 33 ms PCM reader and the kiosk `--disable-gpu` flag;
- `checkChannel` selects this release.

Pi installation, the host refresh and the physical checks were not observed: screen rest staying on, rendering without GPU, and audio stability.

### Approval

The owner approved the combined candidate on 22 November 2026 with “zeker”, in answer to whether to push and publish it once the tests pass. The scope is in [hotfix-3-16-1.md](hotfix-3-16-1.md): the screen-rest and power-widget fixes, merged with the other agent's `hotfix/tas58xx-audio-stability` branch (Pi 4 + Louder HAT stability tuning). The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live hardware experiment or physical confirmation.

## GUI 3.16.0 REST — published

Merged via PR #21 as `dbdca6015dd18a34296be0bde90f01622e7176bf` on 22 November 2026 after all six PR CI jobs passed on head `49d14af` (two CI failures on the first head were fixed within scope: offline tests still used the old rest-view select, and widgets must stay at least 80 px tall). Verify on `main` (run 45009306563) passed. Publish signed preview (run 45009888213) passed, including its channel check.

Verified independently from this session:
- the signature verifies with the unchanged project key;
- the manifest names commit `dbdca60`, release `2026.11.22-rest.1` and label "GUI 3.16.0 · REST", and the archive hash matches;
- `release-bundle verify` confirms 412 files with cache v67; the three bundled rest photos carry no EXIF;
- `checkChannel` selects this release.

Pi installation, the host refresh and physical checks (backlight off, phone photo upload) were not observed.

### Approval

The owner approved publishing on 22 November 2026 with “ja voeg maar toe. en push maar” (add the power warning, then push). The scope is in [rest-3-16.md](rest-3-16.md): city location, calm skipping, screen preservation, rest previews and backgrounds with the owner's photos and phone upload, auto-hiding header, widget fit/order/position, Developer → Values, the onset sync save fix and the lower-PD-contract notice. The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full CI passes. It authorizes no live PD request or physical confirmation. The owner's readout that day showed every PD offer capped at 3 A; that is a supply/cable observation, not a confirmed cause.

## GUI 3.15.3 HOTFIX — published

Merged via PR #20 as `73b45a089625317213f342ea26dc04cf6b8ea8f5` on 21 November 2026 after all six PR CI jobs passed. Verify on `main` (run 44894739774) passed. Publish signed preview (run 44895321505) signed and published release `ota-preview-73b45a089625317213f342ea26dc04cf6b8ea8f5`. Its public channel check got HTTP 403 on the shared runner, so the failed job was re-run once.

Verified independently from this session:
- the signature verifies with the unchanged project key;
- the manifest names commit `73b45a0`, release `2026.11.21-hotfix.1` and label "GUI 3.15.3 · HOTFIX", and the archive hash matches;
- `release-bundle verify` confirms 403 files with cache v66;
- `checkChannel` selects this release.

Pi installation and the host refresh were not observed.

On 21 November 2026 the owner approved this update with "ja, widget fix erbij en dan pushen" (yes, add the widget fix and push). That was the answer to the proposal to release the power and sync fixes now and add the widget test fix. Scope: release `2026.11.21-hotfix.1`, cache 66: automatic pause and visible refusals for power setup, journaled manager refusals, sample-clock sync timing with separate clipping and stall messages, and the widget test fix. The reference timing stays deferred, at zero. See [hotfix-3-15-3.md](hotfix-3-15-3.md).

Also reported by the owner on 21 November 2026: **100 W works** on the Pi with the 3.15.2 power setup, after pausing playback. This is the owner's own report; the contract details were not seen here.

The owner's further feedback is scoped for 3.16, not this update: widgets, an auto-hiding header, screen off after inactivity, screen-rest previews and backgrounds, artwork while skipping, and a time-zone location.

## GUI 3.15.2 HOTFIX — published

Merged via PR #19 as `232475e95425de30adcd3c268afd3b882cc01766` on 20 November 2026 after all six PR CI jobs passed. Verify on `main` (run 44754439705) and Publish signed preview (run 44755610081) passed on the first attempt, including the public channel check. Release `ota-preview-232475e95425de30adcd3c268afd3b882cc01766` is public.

Verified independently from this session:
- the signature verifies with the unchanged project key;
- the manifest names commit `232475e`, release `2026.11.20-hotfix.3` and label "GUI 3.15.2 · HOTFIX", and the archive hash matches;
- `release-bundle verify` confirms 401 files with cache v65;
- `update-appliance.sh` in the archive sets `RemoveIPC=no`;
- `checkChannel` selects this release.

Pi installation, the host refresh plus restart, and the power wizard on the Pi were not observed. The 3.15.1 publish re-run (attempt 2 of run 44748600414) also passed.

**Owner hardware confirmation, 20 November 2026:** the owner confirmed the INA228 VBUS voltage-sense wiring ("Yes confirmed") when asked about `voltageSenseVerified` being on. The reading at that time was 20.13 V on a 20 V contract. This is the first physical confirmation of VBUS; the current path had already been confirmed.

On 20 November 2026 the owner approved this update with "ja en dan pushen als alles klaar is" (yes, then push when everything is ready). It came after the owner asked to fix the 100 W issue first and had been told about the other changes. Scope: release `2026.11.20-hotfix.3`, cache 65:
- the power setup explains why it cannot start and can re-read the helper capabilities;
- logind `RemoveIPC=no` keeps the player's PCM export;
- no "analysis off" reminder when the owner switched analysis off;
- no duplicate Now Playing heading;
- a clearer queue choice.

See [hotfix-3-15-2.md](hotfix-3-15-2.md). The audio analysis fix needs `sudo bash /opt/daw-one/deploy/update-appliance.sh --apply` and a restart on the Pi. The approval does not cover live power experiments; the 100 W request remains the owner's own confirmed action.

## GUI 3.15.1 SYNC — published

Merged via PR #18 as `9c5620d5dbe5e71c638c8d4b9539be284c3e7428` on 20 November 2026 after all six PR CI jobs passed. Verify on `main` (run 44747531138) passed. Publish signed preview (run 44748600414) signed and published release `ota-preview-9c5620d5dbe5e71c638c8d4b9539be284c3e7428`. Its public channel check got HTTP 403 from the unauthenticated GitHub API on the shared runner, so the failed job was re-run once.

Verified independently from this session:
- the signature verifies with the unchanged project key;
- the manifest names commit `9c5620d`, release `2026.11.20-sync.1` and label "GUI 3.15.1 · SYNC", and the archive hash matches;
- `release-bundle verify` confirms 399 files with cache v64;
- `checkChannel` selects this release.

Pi installation, the host refresh and a sync on the Pi were not observed.

On 20 November 2026 the owner approved this update with "ja push maar". Scope: release `2026.11.20-sync.1`, cache 64: onset refinement of the sync lag, a robust screen-path margin, a skip of the first second of the recording, and logging plus history of failed sync attempts. See [sync-3-15-1.md](sync-3-15-1.md).

Local results:
- unit 432/432, Python 111, offline 16/16, sync and automatic-setup browser tests passed;
- the full Chromium run was interrupted by a session restart. On a clean re-run of the affected specs, `lively.spec.js:38` (widgets after Save → Open Now Playing) failed intermittently. It fails the same way on the published 3.15.0 code (`c01f533`) when repeated, so it is a pre-existing timing race, recorded as an open point. GitHub CI decides.

 — published

Merged via PR #17 as `c01f53352aeef1d4a86aa5cae61b429e1575d263` on 20 November 2026.
- **First PR CI run:** failed in `chromium (2/3)`, `remote-share.spec.js`. "Copy link" gave up when `navigator.clipboard` was refused on a secure origin. That was a real flaw, which phones on the LAN could also hit. Fixed in `9f63650`: the code falls back to the classic copy before showing the hand-copy hint, and the test simulates both cases. The new test failed on the old code with the same error and passed with the fix.
- **After the fix:** all six PR jobs passed. Verify on `main` (run 44730736586) and Publish signed preview (run 44731735551) passed on the first attempt, including the public channel check.

Release `ota-preview-c01f53352aeef1d4a86aa5cae61b429e1575d263` is public. Verified independently from this session:
- the signature verifies with the unchanged project key;
- the manifest names commit `c01f533`, release `2026.11.20-guide.1` and label "GUI 3.15.0 · GUIDE", and the archive hash matches;
- `release-bundle verify` confirms the full inventory (398 files) with cache v63;
- the archive contains the wizard bundle, the new update page and the Bluetooth transport reporting, and no outreach draft;
- `checkChannel` selects this release.

Pi installation, the host refresh and physical checks were not observed: the wizard with a real microphone, Bluetooth with a real phone, the update duration and the phone invite.

On 20 November 2026 the owner approved this update with "Ja push maar", after being shown the local candidate and its results. Results at approval: unit 429/429, build OK, Python 111, full Chromium 235/235, offline 16/16; WebKit was not run locally.

Scope: release `2026.11.20-guide.1`, cache 63:
- room correction wizard with a check measurement;
- Bluetooth setup steps and the negotiated codec, bitrate and stability;
- full-screen update review and progress with changelog, measured duration and expectations, plus a shared popup style;
- Louder HAT health in Developer → Hardware;
- readable search suggestions with a compact keyboard;
- phone notifications and phone invites.

The Bluetooth details, the duration history and the update page need `sudo bash /opt/daw-one/deploy/update-appliance.sh --apply` on the Pi. See [guide-3-15.md](guide-3-15.md) and [guide-validation.md](guide-validation.md).

## GUI 3.14.2 HOTFIX (idle clock fault) — published

Merged via PR #16 as `1d45d5c0771390457a90848d3d6719870a5cf251` on 20 November 2026 after all six PR CI jobs passed. The final local run also passed: Chromium 227/227 and offline 16/16. Verify on `main` (run 44711873122) and Publish signed preview (run 44712877704) passed on the first attempt, including the public channel check. Release `ota-preview-1d45d5c0771390457a90848d3d6719870a5cf251` is public. Verified independently from this session:
- the signature verifies with the unchanged project key;
- the manifest names commit `1d45d5c`, release `2026.11.20-hotfix.2` and label "GUI 3.14.2 · HOTFIX", and the archive hash matches;
- `release-bundle verify` confirms the full inventory (371 files) with cache v62;
- `blockingFaults` is present in the measurement and manager code;
- `checkChannel` selects this release.

Pi installation, the host refresh and a new sweep were not observed.

On 20 November 2026 the owner approved this update with "ja push". The owner had been told the cause and the fix. Cause, from the owner's read-only journal, amixer and dmesg output: the sweep preparation refused to start on the TAS5825's idle "Fault Clock". The fix is `blockingFaults()`, applied to the measurement, Bluetooth, the startup sound and automatic DSP; real faults still block. Further changes: the preparation logs its reason, and the GUI and docs use the full `/opt/daw-one/deploy/update-appliance.sh` path. Scope: release `2026.11.20-hotfix.2`, cache 62. Local results at approval: unit 426/426, build OK, Python 109; the full Chromium run was in progress with no failures. The fix reaches the Pi only through `sudo bash /opt/daw-one/deploy/update-appliance.sh --apply`.

## GUI 3.14.1 HOTFIX (sweep diagnostics, privacy clean-up) — published

Merged via PR #15 as `2fc164ef45c3577a5b486685c1a49c386cedef6a` on 20 November 2026 after all six PR CI jobs passed (check 22/24, Chromium 1–3/3, offline + WebKit). Verify on `main` (run 44705067629) and Publish signed preview (run 44705999034) passed on the first attempt, including the public channel check. Release `ota-preview-2fc164ef45c3577a5b486685c1a49c386cedef6a` is public. Verified independently from this session:
- the signature verifies with the unchanged project key;
- the manifest names commit `2fc164e`, release `2026.11.20-hotfix.1` and label "GUI 3.14.1 · HOTFIX", and the archive hash matches;
- `release-bundle verify` confirms the full inventory (371 files) with cache v61;
- the archive no longer contains the outreach draft;
- the device selector (`checkChannel`) picks this release.

Pi installation, the host-helper refresh and a new sweep on the real hardware were not observed.

On 20 November 2026 the owner approved this update with "a, ik wil dit voorkomen voortaan, daarna mag je pushen". This was the answer to the choice about the outreach draft found in `docs/`: A meant remove the draft and the named reference, keep git history, and prevent it from now on, then push. Scope: release `2026.11.20-hotfix.1`, cache 61. It contains:
- sweep-detection diagnostics, a wider lag search, a 7 s capture and robustness against a USB-microphone start-up burst (see [sweep-diagnostics-validation.md](sweep-diagnostics-validation.md); the cause was inferred from the owner's read-only `status.json`, with no audio);
- removal of `docs/sonocotta-follow-up.md` and the named reference in `docs/design/interaction-next-proposal.md`;
- `tests/privacy.test.js` and the Privacy rule in `AGENTS.md`.

The draft remains in git history (rewriting it was option B, which the owner did not choose). The measurement part reaches the Pi only through `sudo bash deploy/update-appliance.sh --apply`.

## GUI 3.14.0 SOUND (includes 3.11.3 QUEUE, 3.12.0 PARTY, 3.13.0 OFFLINE) — published

Merged via PR #14 as `7a4caf513bf2d8d26a2a92f9d09c6532190973bd` on 19 November 2026 after all six PR CI jobs passed. Verify on `main` passed. Publish signed preview (run 44641052284) signed and published release `ota-preview-7a4caf513bf2d8d26a2a92f9d09c6532190973bd`; its public channel check got HTTP 403 from the unauthenticated GitHub API on the shared runner, and the failed job was re-run once (attempt 2 passed in full, including the public channel check). Verified independently from this session: the signature verifies with the unchanged project key; the manifest names commit `7a4caf5`, release `2026.11.19-sound.1` and label "GUI 3.14.0 · SOUND"; the archive hash matches; the inventory is complete (370 files, cache v60, `deploy/manager/reboot.sh` included); `checkChannel` selects it. Not observed on the Pi: guest pairing with PIN over the home Wi-Fi, local pause and volume on the real Louder while Music Assistant is down (needs the host-helper refresh), a Docker install of Music Assistant, saving a queue as a playlist on the owner's server, and listening with the simple sound layer.

On 19 November 2026 the owner approved publishing all four local candidates with "Ja push alles". The owner had been told the scope, the local results (full Chromium on the final state 225/226 with the one test-isolation failure fixed and re-run 9/9, offline 16/16, unit 420/420; 3.11.3 alone 222/222 and 16/16), the host-helper refresh needed for local volume, and that the cold-boot item stays separate. They build on each other and a device installs the newest, so they are published as one OTA, `2026.11.19-sound.1` (cache 60), with combined release notes. Scope: `docs/queue-3-11-3.md`, `docs/party-3-12.md`, `docs/offline-3-13.md`, `docs/sound-3-14.md`. The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full configured CI passes. It does not cover live hardware experiments or physical confirmations.

## GUI 3.11.2 ENDLESS — published

Merged via PR #13 as `393b82a3b2dc9b99ef221394ee07d2a46636e6fe` on 19 November 2026 after all six PR CI jobs passed. Verify on `main` and Publish signed preview (run 44628902804) passed on the first attempt, including the public channel check. Release `ota-preview-393b82a3b2dc9b99ef221394ee07d2a46636e6fe` is public. Verified independently: the signature verifies with the unchanged project key; the manifest names commit `393b82a`, release `2026.11.19-lively.3` and label "GUI 3.11.2 · ENDLESS"; the archive hash matches; the inventory is complete (366 files, cache v56); `checkChannel` selects it. The final local run passed Chromium 220/220 and offline 16/16. Not observed on the Pi: the readiness check against the owner's Music Assistant (Tidal/Spotify/YouTube Music) and the queue filling itself.

On 19 November 2026 the owner approved the local GUI 3.11.2 ENDLESS candidate (`2026.11.19-lively.3`, cache 56) with "Ja ga door". The owner had been told about the scope ("Keep the music playing", on by default, with a read-only Music Assistant readiness check when switched on, TuneBox's own queue only) and that the full local Chromium run was in progress (152 passed, no failures at that point). Scope: `docs/endless-3-11-2.md`. The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full configured CI passes. It does not cover live hardware experiments or physical confirmations.

## GUI 3.11.1 STYLE — published

Merged via PR #12 as `a6ec18028f6f575104174304d77b434c136b81f1` on 19 November 2026. The first PR CI run failed in `polish.spec.js:19`: the test still expected the skin's serif in the wizard, while Inter is now the default by design. The test was updated to choose "Skin font" (`87f2e8c`), after which all six PR jobs passed. Verify on `main` and Publish signed preview (run 44623863340) passed on the first attempt, including the public channel check. Release `ota-preview-a6ec18028f6f575104174304d77b434c136b81f1` is public. Verified independently: the signature verifies with the unchanged project key; the manifest names commit `a6ec180`, release `2026.11.19-lively.2` and label "GUI 3.11.1 · STYLE"; the archive hash matches; the inventory is complete (365 files, cache v55, Inter woff2 + OFL in `dist/fonts`); `checkChannel` selects it. Local results: Chromium 218 passed with the one test above failing before its fix (that file re-run 4/4 after the fix), offline 16/16. Pi installation and physical acceptance were not observed (fonts on the DSI panel, soft mute on the real player).

On 19 November 2026 the owner approved the local GUI 3.11.1 STYLE candidate (`2026.11.19-lively.2`, cache 55) with "Push maar". The owner had been told about the changes (Inter interface font with Manrope Heavy / skin font choice, readable type scale, Settings artwork backdrop, soft mute for players without native mute) and that the local full Chromium run was in progress (103 passed, no failures at that point). Scope: `docs/style-3-11-1.md`. The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full configured CI passes. It does not cover live hardware experiments or physical confirmations. "Keep the music playing" (endless mode), asked about in the same message, is not part of this update.

## GUI 3.11.0 LIVELY (incl. 3.10.1 HOTFIX) — published

Merged via PR #11 as `4d358b18b10ea6b866beddb3cd8229586184e713` on 19 November 2026 after full PR CI passed (check 22/24, Chromium 1–3/3, offline + WebKit). Verify on `main` passed, and Publish signed preview (run 44614701213) passed on the first attempt, including the public channel check. Release `ota-preview-4d358b18b10ea6b866beddb3cd8229586184e713` is public. Verified independently from this session: the signature verifies with the project key (unchanged since 3.9.2), the manifest names commit `4d358b1`, release `2026.11.19-lively.1` and label "GUI 3.11.0 · LIVELY", the archive hash matches, the inventory is complete (353 files, cache v54), and the device selector (`checkChannel`) picks this release. The final local run before merge passed Chromium 217/217, offline 16/16 and Python 109. Pi installation and physical acceptance were not observed, including queue seek on the real server, backdrop smoothness, widget values and the remote on a phone.

On 19 November 2026 the owner wrote "Push m" (read as "Push maar") after being shown the local 3.10.1 HOTFIX (scrub through the Music Assistant queue; cause confirmed on the Pi: the player reports no `seek`) and the 3.11.0 LIVELY candidate (`2026.11.19-lively.1`, cache 54: artwork backdrop, Now Playing widgets, phone remote in TuneBox style). It was published as one update, 3.11.0, which includes the 3.10.1 fix. The local full Chromium run was still in progress (155 tests passed, no failures at that point). Scope: `docs/hotfix-3-10-1.md` and `docs/lively-3-11.md`. The approval covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full configured CI passes. It does not cover live hardware experiments or physical confirmations. A mute fallback for players without `volume_mute` is not in this scope.

## GUI 3.10.0 POLISH — published

On 19 November 2026 the owner confirmed that 3.10.0 is installed on the Pi ("Ziet er prachtig uit", then "Ja" when asked whether this was on the real screen). Individual points ("Update installed" notice, footer volume and scrubbing by touch, startup title over the splash, restart controls after the host-helper refresh) have not been reported separately and stay open.

Merged via PR #9 (`65fcce0`) and fix PR #10 as `e5501444e9b05edaec0ad85128e07aa65571173f` on 19 November 2026; full PR CI passed on both. The first Verify on `main` (`65fcce0`) failed: a navigation tap during a save was silently dropped (an earlier race, fixed in #10 with regression tests). Verify on `e550144` passed. Publish signed preview (run 44601496793) signed and published release `ota-preview-e5501444e9b05edaec0ad85128e07aa65571173f` ("GUI 3.10.0 · POLISH · preview"), but its public channel check got HTTP 403 from the unauthenticated GitHub API on the shared runner. That check was done independently from this session: the manifest signature verifies with the project key (identical to the key in the 3.9.2 archive); the manifest names commit `e550144`, release `2026.11.19-polish.1`, label "GUI 3.10.0 · POLISH" and the archive hash; `release-bundle verify` confirms the complete inventory (344 files); the device selector (`checkChannel`) picks this release from the public preview channel. The failed job was re-run once (attempt 2): Publish signed preview passed in full, including the public channel check. Pi installation and physical acceptance were not observed; the restart controls also need a host-helper refresh on the Pi.

On 19 November 2026 the owner approved the local GUI 3.10.0 POLISH candidate (`2026.11.19-polish.1`, cache 52) with "Push maar", after being told about the changes, the local results (unit 407/407, Python 109, Chromium 210/210, offline 16/16) and that WebKit and GitHub CI had not run. Scope: roadmap §3.10 items 2, 3, 4, 6, 10, 11, 12, 13, 14, 15, 17 and 18 as listed in `docs/polish-3-10.md`. The approval covers the review branch `claude/ota-update-test-status-alqo95`, required CI and fixes within this scope, merge and signed preview publication after the full configured CI passes. It does not cover live hardware experiments, a reboot or service restart on the Pi, or physical confirmations. The new restart controls also need a one-time host-helper refresh on the Pi.

## GUI 3.9.2 HOTFIX — published

Merged via PR #8 as `f3a7e37a0fb22e9dd47e332bb84d944bdf62bc15` on 19 November 2026 after full PR CI passed; Verify on `main` and Publish signed preview passed, and release `ota-preview-f3a7e37a0fb22e9dd47e332bb84d944bdf62bc15` ("GUI 3.9.2 · HOTFIX · preview") is public with archive, manifest and signature. After approval, the owner's next sweep on 3.9.1 reported both channels "no sweep detected" (correlation 0.042/0.201, delays 177/207 ms, both audible); the hotfix therefore also replaced the correlation/bass-third rule with matched-filter peak prominence (≥ 12) plus middle/last-third energy. Pi installation not yet observed.


On 19 November 2026 the owner asked for a hotfix rather than a new named update, and approved it with "push maar als het werkt". The owner reported 3.9.1 installed, a working sweep with SNR left −1.1 dB / right 9.6 dB (left audibly played; Louder Digital 103/127, Analog Gain 31/31, channel gains 0 dB). Scope: SNR from the aligned sweep window against the quiet lead-in after microphone start-up (and the tail), missing-dB tip per channel, and an optional retry 6 dB louder with consent, limited to −36/−30/−24 dBFS and validated in the UI, manager and capture helper. Release `2026.11.19-update-flow.2`, cache 51. Covers push, required CI, merge and signed preview publication after the full CI passes.

## GUI 3.9.1 UPDATE FLOW — published

Merged via PR #7 as `d7e96962f83f70db4568e0d3a23f4f801432b559` on 19 November 2026. Verify on `main` passed in about 6.5 minutes with the new CI, Publish signed preview passed including the public channel check, and release `ota-preview-d7e96962f83f70db4568e0d3a23f4f801432b559` ("GUI 3.9.1 · UPDATE FLOW · preview") is public with archive, manifest and signature. Pi installation not yet observed.


On 19 November 2026 the owner approved GUI 3.9.1 UPDATE FLOW (`2026.11.19-update-flow.1`, cache 50) with "ja push maar als de tests groen zijn": push once the local tests are green. Scope: manual install while Music Assistant is offline when the local ALSA output is silent (automatic installs unchanged), Install button independent of the global device-activity flag with persistent error/started messages, on-screen notice when the opt-in PD startup guard keeps the player stopped, `player-missing` Music Assistant status, manager restart in the measurement/sync installers (EROFS fix), missing-install reason under the sweep button, Results opening after a sweep, plus the CI speed-up and documentation on the same branch (PR #7). Covers the review branch, required CI and fixes within this scope, merge and signed preview publication after the full configured CI passes. It does not cover hardware actions or physical confirmations.

## CI speed-up (no app change)

On 19 November 2026 the owner approved pushing the CI restructure (preinstalled Playwright image, sharded browser tests, one run per pull request) and the 3.9.0 publication record with "jazeker moet je die pushen!". No application code or release ID changes. Merging it to `main` makes the publish workflow sign a new preview build with the same app and release ID (`2026.11.19-remote.1`); merging therefore needs the owner's go-ahead.

## GUI 3.9.0 REMOTE — published

Merged via PR #6 as `6fb1406b3359f8523299f906fed16cabe7ee51e2` on 19 November 2026. The first Verify run on `main` was cancelled by the 25-minute job timeout while the browser install stalled on the Ubuntu mirror; one re-run passed, Publish signed preview passed including the public channel check, and release `ota-preview-6fb1406b3359f8523299f906fed16cabe7ee51e2` ("GUI 3.9.0 · REMOTE · preview") is public with archive, manifest (label and notes) and signature. Pi installation and physical acceptance were not observed at publication.

The owner reported on 19 November 2026 that 3.9.0 installed on the Pi, after the local player was restored. Installation had been blocked because `tunebox-player.service` could not start: the opt-in `startupMaximum20V` policy was enabled while the last PD request had failed with an I²C `[Errno 5] Input/output error`, so `player_power_guard.py` kept the player stopped; Music Assistant therefore could not sync the player and manual install refused (playback state unknown). The owner disabled the startup policy on the device. Remote pairing, the room sweep and the volume rail were not yet reported.

On 19 November 2026 the owner approved the GUI 3.9.0 REMOTE candidate (`2026.11.19-remote.1`, cache 49) with "ja push maar", after being told it was committed locally and that the final local Chromium/offline/WebKit run was still in progress. Scope: phone remote control by QR code; room-measurement start fix, remaining time, large stop button and automatic stop of other audio after confirmation; volume rail on the 1280×800 Now Playing screen; tap-to-step volume; readable update names. The approval covers the review branch (`claude/ota-update-test-status-alqo95`, PR #6, which also carries the AGENTS.md cleanup), required CI and fixes within this scope, merge and signed preview publication after the full configured CI passes. It does not cover live hardware experiments or physical confirmations; phone pairing over the real Wi-Fi, a real microphone sweep and the Pi screen layout remain unobserved.

## GUI 3.8.3 PD QUERY — published

Merged via PR #5 as `ffc0be8801584c83170e3f22ec0db0ca75f04caa` on 19 November 2026 (merge performed by the owner). Verify on `main` passed, Publish signed preview passed including the public channel check, and release `ota-preview-ffc0be8801584c83170e3f22ec0db0ca75f04caa` is public with archive, manifest and signature. Pi installation and physical acceptance were not observed.

### GUI 3.8.3 publication approval

On 19 November 2026 the owner explicitly approved publishing this expanded candidate with “Als je klaar bent mag je ota pushen”. This authorizes the scoped review branch, required CI and fixes within this update, merge and signed preview publication after the configured checks pass. It includes the HUSB238 source-query repair and the requested beginner wording, Developer organization, visible waiting and cursor corrections (release `2026.11.18-pd-query.1`, cache 48). It does not authorize live PD experiments or fabricated hardware confirmation. Physical cold-start and power acceptance remain separately unobserved.

### Current HUSB238 source-query repair

The owner subsequently asked to include beginner-friendly wizard/settings wording, move engineering controls under Developer, make waiting visible and remove cursor flashes during cold start/OTA. This extends the same 3.8.3 candidate; publication is now separately approved above. Preserve the existing PD safety/qualification semantics and splash artwork. Revalidate the changed UI, cursor installation under the updater's private umask, first-paint progress page and relevant offline/startup flows. The preceding local review archive is superseded until this expanded candidate is validated.

On 18 November 2026 the owner asked to read the HUSB238 documentation and fix the negotiation while the system is off. This authorizes local implementation and testing of GUI 3.8.3 PD QUERY (`2026.11.18-pd-query.1`, cache 47), not a new push, signed publication or live PD operation. Add an explicit bounded Get_SRC_Cap query before setup/request and an opt-in maximum-offered-20V startup policy; preserve the legacy exact-profile/100W policies, cable confirmations, idle gates and interruption journal. The stored 3A offer does not prove a 5A offer exists. Do not force 5A, select 5V, issue hard reset or invent INA228 voltage-sense confirmation. Complete local validation and present the candidate before separate publication approval.

### GUI 3.8.2 publication approval

On 18 November 2026 the owner explicitly approved the reviewed GUI 3.8.2 PD60 candidate with “Ja push maar”, after being told that 3.8.2 was tested locally and 3.8.1 remained the published OTA. This authorizes the scoped review branch, required CI and fixes within PD60 scope, merge and signed preview publication after the configured checks pass. It does not authorize a live PD request, a voltage change on the Pi or physical INA228 wiring confirmation. Later updates still need separate approval.

After the local review, the owner opened ISET and reported loss of boot. The owner then measured about 5 V at the connected HUSB238 output, attempted an ISET bridge with a crocodile clip and subsequently reported that the Pi boots again. No post-recovery 20 V readback or new 60 W contract has been observed. ISET closed is sufficient for the software request; it is the original 1.25 A startup setting. Keep the startup profile and verified I2C request distinct. VBUS remains unconfirmed.

### Current local offered-profile repair

On 18 November 2026 the owner said “Ja Lets go” to building a stable verified 60 W contract after real readbacks showed 25 W active and 60 W offered. This authorizes local implementation/testing of GUI 3.8.2 PD60 (`2026.11.18-pd60.1`, cache 46), not a new external push, publication or live negotiation. The offered fixed-20 V profile may be verified at 3–5 A; over 3 A still requires 5 A cable confirmation. Preserve legacy strict-100 W semantics, existing safety/OTA/audio gates and unconfirmed VBUS. Prepare a concrete tested candidate before requesting separate publication approval. See [the scope](docs/pd60-setup.md) and [validation](docs/pd60-validation.md).

GUI 3.8.1 PD was published at `fa5707c6130ffb2c38a4d5378a4305c9f28af867`; the owner confirmed installation. Real measurements show the INA228 ADC running but VBUS near 0 V, so its voltage-sense wiring remains unverified. Do not mark it confirmed in software.

### User approval for updates

The owner separately approved the reviewed GUI 3.8.1 PD candidate with “Push maar” on 18 November 2026. This authorizes its review branch, required checks and CI fixes within this PD scope, merge and signed preview OTA publication after the full configured CI passes. No new live PD request or physical VBUS confirmation is authorized by publication. This approval is specific to this update; later updates still require permission.


## Earlier records (3.5.0 – 3.8.0)

The owner requested a local patch for the observed 25 W contract and missing consumption, then said “Go” to continue on 18 November 2026. This authorizes local implementation/testing of GUI 3.8.1 PD (`2026.11.18-pd.1`, cache 45), not an external push or live negotiation. This new request extends the earlier POWER read-only scope only to a separately confirmed fixed 20 V / 5 A request, verified readback and opt-in qualified startup. See docs/pd-100w-patch.md. Telemetry stays read-only; no arbitrary voltages, resets, live Pi experiments or invented VBUS confirmations. Present the completed patch and tests before seeking approval to publish it. Prior POWER publication approval does not carry over.

The owner requires explicit permission before pushing or publishing updates.

- Prepare changes locally and complete the relevant tests first.
- Present the concrete changes and validation results for review.
- Do not push commits, publish GitHub releases, trigger OTA publication, or deploy an update without the owner's explicit approval for that update.
- Earlier blanket authorization to push updates does not override this requirement, established on 2026-11-13.
- Local edits, builds, tests and read-only checks remain authorized within the requested task.

The owner approved publishing GUI 3.5.0 to the preview channel on 2026-11-14. That approval is specific to this update and does not authorize later updates.

### Performance and candidate review

Follow [the development workflow](docs/development-workflow.md) for GUI/system changes. Preserve before/after evidence, keep simulator and Pi measurements distinct, and check safe volume gestures, local/group audio independence, offline recovery and update progress when affected. Before publishing a candidate, notify the owner and collect their remaining improvement points.

The owner approved the reviewed GUI 3.6.0 CONNECT candidate with "Oké push it" on 2026-11-16. It was merged as `cbb7a7e64a78cfb96dad9d07953e05e969d7edaf` and published to preview through successful Verify/signing workflows. The public signature, complete inventory, approved runtime sources and channel selection were independently checked. Pi installation and physical acceptance were not observed here.

Later controls work, including manual-update pausing and the implemented wizard/DSP/sync work in [setup-automation.md](docs/setup-automation.md) and remaining proposals in [next-controls.md](docs/next-controls.md), was initially local only. The owner authorized publication of the SETUP candidate on 2026-11-17, as recorded below. The owner chose manual installs to pause music and scheduled installs to wait for idle. The owner will make the splash in Canva; do not change it as part of this work.

The local SETUP candidate is GUI 3.7.0, release `2026.11.16-setup.1`, service-worker revision 42. Connection choices are additive: Wi-Fi/Ethernet/Bluetooth and Music Assistant may coexist. Optional sound/sync wizards never become mandatory for finishing basic setup. See [validation](docs/setup-validation.md); browser/socket/package fixture checks are blocked by the current sandbox and must not be called passed. The owner authorized this candidate with "Push maar" on 2026-11-17 after being told which checks remain open. This authorization covers the review branch, CI fixes within this scope, merge and signed preview OTA publication. Run the full available GitHub CI before merge/publication. Physical Pi and microphone acceptance remain separate, unobserved checks.

GUI 3.7.0 was subsequently pushed as `df308ecb237fbff723cab98e464617e3671ce291`. Its public signature, complete archive/source inventory and preview selection were independently verified. The owner now reports that OTA runs but DSP Save fails. A separate local repair candidate, GUI 3.7.1 DSP (`2026.11.17-dsp.1`, cache 43), adds the amixer `--` option boundary for negative values in all four DSP write paths, with native GNU parser regression tests. The owner separately approved this reviewed repair with "Ja go" on 2026-11-17. This authorizes its review branch, required checks and fixes within this DSP scope, merge and signed preview publication. Do not treat this approval as permission for later updates. The owner confirmed a readable Equalizer with On=0/Off=1, current value 1 and cget exit 0 after restoring redirected SSH stdout; physical Save/readback of the repair remains unobserved.

GUI 3.7.1 DSP was published and independently verified at `99a60d9139cdda2ddefe54ac8054ea3344202706`. The next local candidate is GUI 3.8.0 POWER (`2026.11.17-power.1`, cache 44): INA228 consumption and HUSB238 contract telemetry. The owner confirmed both Adafruit boards and series current wiring; VBUS voltage sense remains unconfirmed. See docs/power-monitoring.md and docs/power-validation.md. The owner separately approved this reviewed candidate on 17 November 2026 with “Zodra je klaar bent mag je de Ota pushen”. This authorizes its review branch, required CI fixes within POWER scope, merge and signed preview publication after the full available CI passes. Physical board acceptance remains unobserved; the INA228 VBUS confirmation must remain false until actually verified. Complete available local checks and report blocked browser/socket checks honestly; CI must pass on the approved review branch and before signed publication. PD hardware remains read-only; do not add voltage requests/resets on the live Pi supply.
