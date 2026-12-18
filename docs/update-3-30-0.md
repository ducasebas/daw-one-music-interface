# GUI 3.30.0 · LIKES

Candidate `2026.12.18-likes.2`, cache130, based on approved main `e682b1b` (3.29.12). Push, review, CI fixes, merge and signed preview publication were approved on18 December2026, conditional on the full configured CI passing. Automatic installation on the Pi is not requested.

Now Playing has no quick way to save the audible song in the linked music accounts. An optional heart submits one add-only Like through Music Assistant. Its ordinary player state supplies the pending, saved or partial result; no extra polling feed is introduced. Repeated presses cannot unlike a song. Existing library favourite menus retain their normal native MA behaviour.

The 3.29.12 Play along fix is retained unchanged: stopping TuneBox's independent music and joining the selected leader remain one confirmed request. No Like handler sends a stop, join, playback, source or volume command. The new release/cache identity prevents an old shell from hiding the feature after installation.

## Native MA boundary

The companion MA integration supplies authenticated `music_synergy/like_current` and `music_synergy/like_status` commands and `extra_attributes.music_synergy_like` on player state. MA's native provider search, recording parser, account authentication and library writes do the work. The bridge adds current-source capture, ambiguity checks, per-account acknowledgements and bounded background jobs. These namespaced commands are an optional extension, not stock MA API endpoints.

The heart is hidden when that extension or current-song metadata is absent. It uses the selected player's current identity and existing room revision. An AirPlay stream with missing metadata never falls back to the previous MA queue. Different recordings are refused rather than guessed. Spotify and Tidal account results remain separate; one successful save cannot disguise a failed account.

The server retains the existing device nonce, settings lock and read-only checks. Browser responses for a previous song are discarded. A room/source change also invalidates a delayed request. No MA or Spotify token is sent to the browser or written into the service-worker cache. Saving a favourite does not choose which provider plays the audio; the separate lossless source policy is unchanged.

## Delivery

This changes application/server files, translated UI strings, release metadata and the static-shell cache only. It preserves the pinned3.28.3 host/progress payload, installer pacing, local amplifier controls and audio services. The companion MA/HA activation and remote button mapping are separate from this TuneBox OTA.

See [validation](update-3-30-0-validation.md). Real-device touch, account saves, source metadata, physical remote operation and listening acceptance remain open. Publication follows the recorded approval and the complete configured CI under [AGENTS.md](../AGENTS.md).
