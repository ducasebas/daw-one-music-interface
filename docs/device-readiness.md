# Device readiness and playback control

GUI 3.27.0 READY (`2026.12.02-ready.1`, cache 98), approved for publication on
2 December 2026. The earlier local FLOW candidate was integrated onto main 3.26.1
before publication. [Validation](device-readiness-validation.md) separates those
historical measurements from the combined candidate's tests.

The current version retains Bluetooth metadata/controls, the default 60% drag cap,
GPU choice, 900 MHz install cap, three-second pauses between heavy install steps,
low-priority extraction, runtime reuse and the existing backlight dim/restore path.
During manual preparation it dims through that existing controller and, when fresh
controller telemetry exists, waits up to four seconds for a brightness of 5% or
less before handoff. Failure stops before requesting installation.

## Explicit install, restart and power off

The interface shows one preparation flow: check this TuneBox, prepare its local
audio, save its listening position, dim the interface, then hand over to the device
manager. The first message lasts at least 900 ms, ordinary preparation steps at
least 450 ms, the fade 750 ms and Ready at least 700 ms. Work taking longer keeps
its real waiting state. The browser acknowledges a painted fade; missing browser
feedback has a five-second bound. This is a visual transition with readable
progress, not a new GPIO or hardware-backlight setting.

During preparation, other playback and room mutations are blocked. Existing idle
gates also see the device as busy until handoff, including an older updater's idle
check. Status, feedback and read-only information remain available. No power action
or audio command is silently retried after failure. Manual installs prepare audio;
scheduled installs keep the existing wait-for-idle policy.

A local follower leaves its dynamic group, then only TuneBox is paused and selected
for control. A remote room selected on the screen is not paused. A playing TuneBox
which leads other rooms must first move playback in Rooms; preparation refuses to
dismantle that playing group. Permanent grouping and unavailable local players are
also explicit failures. This avoids claiming uninterrupted group handoff where the
server/provider has not confirmed it. Bluetooth can be stopped through its existing
bounded helper. Microphone/sync activity retains the existing update safety gates.

Power-off and restart retain their installed fixed root helpers. Software halt
does not disconnect the HAT supply. No power negotiation, amplifier gain, driver,
sample-rate, GPIO or EEPROM setting is changed by this candidate.

## Correct room during volume and transport requests

Snapshots include the selected player and stable room-graph revision. New wall
and paired-phone requests carry that original target. The backend checks it before
the command and again after the refresh; a changed group cannot receive a stale
command. Older clients are bound to the server's target when their request arrives.

The volume lane keeps one request in flight and only the newest pending value.
It captures the original sender, drops old pending work on a scope change and never
replays it against a different player. An active drag or hold also ends when its
scope changes. A delayed response cannot overwrite a more recent room selection
on the wall. Existing ceilings, proportional group volume and safe gesture rules
are retained. Volume and mute operations show feedback on the control involved.
Footer mute and queue selection/removal also show a spinner on the requested
control. Other queue rows do not appear busy. A rejected command clears pending
feedback, leaves the controls usable and displays the actual error.

Music Assistant refreshes are capped at two passes per awaited operation; further
changes schedule a later refresh instead of keeping a command pending forever.

## Header and queue

Queue growth and changes in selection/group topology reveal the header and restart
its quiet-time countdown. A queue badge uses Music Assistant's total item count
when supplied, otherwise the currently known items. Progress and volume-only
updates do not repeatedly pull the header back down.

Music Assistant remains the owner of the queue. An inactive local queue is now
visible while paused; it is not replaced with the empty-player placeholder. A
small checkpoint saves the last local independent item and position, bounded to
one periodic write per ten seconds and forced during preparation. It contains no
stream URL or credentials. A new boot offers Continue listening only if the same
server/local queue and item still exist. Nothing plays automatically. The request
rechecks the item, local independence, connection, permissions and volume ceiling.
It uses `player_queues/play_index` with the saved position and fade-in. The offer
can be dismissed without starting music.

The checkpoint does not reconstruct a queue deleted from Music Assistant, restore
a different room's queue, or bypass a changed server or high volume. Physical
playback position remains dependent on Music Assistant's reported timing.

Protocol reference: [Music Assistant 2.10.8 queue controller](https://github.com/music-assistant/server/blob/2.10.8/music_assistant/controllers/player_queues/controller.py).

## Update timing

The updater and public status use boot identity and monotonic uptime for elapsed
and current-phase time. Completed durations freeze at completion; data from another
boot is not treated as a live clock. The previous five real installations still
provide the duration estimate. An overrun is shown as ongoing work rather than a
zero-seconds countdown. Duration formatting carries rounded seconds into minutes.

Quick technical phases remain visible for at least 900 ms. Failure and rollback
do not wait for cosmetic timing. The existing signature, payload, startup health,
rollback, runtime preflight and public commit-marker checks remain in place.

## Bounded host maintenance

The installed-3.26 payload fixture must select the light updater-only route.
Only existing `deploy/ota` modules are refreshed. Manager modules, progress page,
button reader/installer, display, networking, audio and kiosk source stay unchanged.
Playback queue selection and monotonic status projection are application modules,
so the installed manager dependency tree is preserved. The optional button reader
refresh and its held-at-boot behavior remain deferred to deliberate installation.
The existing maintenance opt-out remains effective.

These are source and simulator results. Real Pi dimming, local/group continuity,
queue-position accuracy, restart, halt wake and the prior interruption cause still
require device observations. Publication needs separate approval and exact-commit
CI under the repository workflow.
