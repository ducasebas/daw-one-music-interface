# Settings pages and deliberate touch adjustments

Candidate GUI 3.29.0 SETTINGS (`2026.12.12-settings.1`, cache 117), based on GUI 3.28.13 RECOVERY, main `1d2674a`. The owner approved publishing the complete expanded candidate on 13 December 2026; see [release history](release-history.md). Required CI and physical acceptance remain separate.

Before publication the owner also requested [retro visual effects](retro-party-effects.md) inside the ordinary Now Playing view, without a separate full-screen mode. That addition preserves this settings work; its combined build/package and later checks are recorded in [retro validation](retro-party-effects-validation.md).

## Reported interaction

A vertical swipe through settings can unintentionally move a slider. Microphone room measurement and its calibration options are hard to find. Review all settings pages for consistent grouping, readable controls and a clear way to save or leave.

## Scope

- A shared settings range control leaves vertical swipes to native scrolling. A tap does not change a value; a deliberate horizontal drag adjusts relative to the starting value. Keyboard control remains available. Apply it to settings and setup journeys, including microphone target controls, without replacing the independent live-volume or seek gestures.
- Organize 29 settings pages under the existing six categories. Separate sound, equalizer, speakers, microphone room measurement, visualizer and synchronization. Separate brightness, rest, Now Playing and widgets; give volume and sharing their own playback pages and connection methods their own pages. Keep old numeric links valid, including a safe category fallback in the older desktop interface.
- Keep page navigation and save actions in fixed rows. Page hints explain what changes and when it applies; scrolling hints occupy their own space instead of covering controls. Warn before leaving unsaved edits, including between subpages.
- Put microphone calibration inside the guided microphone step, with an explicit optional-file state. Preserve the separate advanced tools, consent before audible sweeps, output verification, local-only DSP application and restoration behavior.
- Review Dutch/English, narrow and physical 1280×800 layouts, loading/error states, scroll and slider gestures, save/cancel and the existing audio independence/recovery flows.

No gain increase, routing change, PD experiment, microphone measurement or deployment is part of this local UI work. Preserve the current readback repair, automatic-sound behavior and all later main-branch fixes. Keep the light update path against the accepted 3.28.3 host inventory.
