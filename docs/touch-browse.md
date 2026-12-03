# GUI 3.27.3 TOUCH — prototype ergonomics

Local candidate `2026.12.03-touch.1`, service-worker cache 101. Based on installed main `68b3ddf660762bb59047757d055a07185ca4ba35` (3.27.2 LOCAL), including its 12-second display-dim confirmation. This update has no publication approval yet. [Validation](touch-browse-validation.md).

## Volume and Radio

The wall footer gives the rail more width while retaining the transport controls and large minus/plus targets. The separate mute button is removed from the wall. Hold minus and plus together for 650 ms to toggle mute once; both fingers must lift before another gesture. A short join window prevents a simultaneous chord from sending an accidental volume increase. Releasing early, cancellation, a changed source, disabled input or a newer mute state cancels the gesture and repetitions. A single tap still steps, and holding plus retains the existing safe drag ceiling.

The percentage is also a labelled, keyboard-accessible mute/unmute button, so one finger can operate it. Local mute stays available when the numeric level is temporarily unknown. Pending feedback belongs to the readout; it does not add another footer action. The shorter visible Radio label retains the existing busy state and queue-fill animation. All volume/mute paths still use the local HAT master. Bluetooth and the paired webremote retain the LOCAL behavior; no group or external volume route is added.

## Browse and search

- Discover, My music and Search no longer repeat the selected header title. On the wall, the redundant heading row is removed; desktop diagnostics retain their software-version status.
- Wall library pages request twelve items, with one result scroll surface between the fixed controls and footer. Compact displays keep three-item pages. The backend accepts only those two page sizes, caches them separately and retains source-filter lookahead so the next page does not skip an item.
- The search keyboard keeps its query and editing controls in a fixed top row, with no second Search title. Suggestions scroll above the keyboard. Tapping the whole song/radio suggestion requests playback; collection suggestions open that collection. Whole song result rows also play directly and show pending feedback. Queue-replacement confirmation is preserved.
- Existing bounded search debounce/cache, paging and error handling remain. There is no background catalogue polling or infinite fetch loop.

## Delivery and hardware scope

The source host-payload comparison with installed LOCAL 3.27.2 reports `kind: none`, no changed host files. The regression baseline records the exact source commit and excludes build-generated files on both sides; it does not claim another signed-archive or physical-file verification. Historical 3.26/READY/LOCAL planner checks remain. No manager, driver, updater, systemd, GPIO, power or amplifier-gain change is included. Preserve GPU on, the 900 MHz install cap, actual dim observation and calm three-second install stages.

## Squeezelite timing investigation

The owner reported a varying audible difference between the two native Squeezelite group members: it could disappear at a track change and return later. Read-only observations showed the same group/track, no recorded Pi throttling, and the Louder device running at 48 kHz, 480-frame periods and a 1,920-frame buffer (10/40 ms). No matching error lines appeared at the player's current log level; that is not proof that no resynchronization occurred.

The complete systemd options advertise `44100-96000` through `plughw`. `/proc` alone is unsuitable for reading that range because Squeezelite tokenizes separators in its own arguments. The pinned [driver](https://github.com/sonocotta/tas5805m-driver-for-raspbian/blob/ac10e740533bd1330aa210ddd227d51bbcb6607d/tas58xx.c) declares 48 kHz; other selected input rates can therefore require conversion. The actual incoming stream rate was not measured, so conversion is a hypothesis, not a proven sync failure.

The owner is trying a fixed 48 kHz flow stream on the local group leader in Music Assistant, starting a fresh group session. The prior setting was queue flow off / Smart; volume, codec, DSP and fixed timing offsets are unchanged. Saving took time but completed. After saving completed and a fresh group session began, the owner reported perfect sync. This confirms that listening trial, not long-term stability or a uniquely isolated cause. This is a separate manual diagnostic trial; TOUCH does not write those MA settings or introduce a fixed correction/rejoin loop. See the [MA player implementation](https://github.com/music-assistant/server/blob/2.10.9/music_assistant/providers/squeezelite/player.py) and [flow policy](https://github.com/music-assistant/server/blob/2.10.9/music_assistant/constants.py).
