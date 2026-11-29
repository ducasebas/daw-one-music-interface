# GUI 3.17.6 · TIDY: scope

Release `2026.11.29-tidy.1`, service-worker cache 79, on top of GUI 3.17.5 (RESTART FIX, `e931b5d`). This is the owner's list of 29 November 2026. Publishing needs the owner's separate approval (see `AGENTS.md`).

| Owner request | Change |
|---|---|
| Header larger, open/close button too | The wall header goes from 96 to 112 px. Navigation buttons are 96 px tall, with 42 px icons and 18 px labels. The brand is 25 px and the clock 28 px. The pull tab goes from 112×22/30 to 168×36/40 px, with a 30 px chevron. Every skin still fits in both languages (`flow-header.spec.js`). |
| Radio button not pretty; move it (first to the header, then "rather in the footer, sorry") | On the wall, "Start song radio" is a footer icon before Keep playing, styled like it (64 px, or 80 px on Now Playing). It appears only when Music Assistant can start a radio for the current song. The large greyed button next to the visualizer is gone. The confirmation dialog is unchanged. |
| Remove unnecessary files | In the repository, the six concept images move from the root to `design/references/`, and the stale `AGENTS.md` "Current state" block is condensed. On the Pi, after a successful install the updater keeps only the running release and the previous one, where it used to keep two extra spares. It also deletes the downloaded archive (about 20 MB) once it has been extracted. |
| Notifications stay after updating | "Update installed" now clears when the notification tray is closed, or after two hours (it used to stay 24 h). An offer of a different release replaces an old outcome. A failure stays while that same release is still on offer. The "Newsletter" placeholder is removed. |
| Power notice more streamlined, only below 90 W | There is one power notice. It warns only below 90 W, or below a lower requirement the owner chose. A 90 W supply after an earlier 100 W contract no longer warns. The explanation of a drop (including the 3 A cable hint) is folded into that single notice. Sensors still compares against the full requirement. |
| Scrolling is jerky; turn the GPU back on | The updater removes `--disable-gpu` from the device's own `kiosk.sh` as it carries it into the new release slot (`KIOSK_GPU=true` in `deploy/ota/verify-tree.mjs`). The kiosk restarts after the light refresh. `deploy/kiosk.sh` itself is unchanged, because changing it would trigger system maintenance; a fresh install still starts without the GPU. A later release can restore the flag exactly. For an immediate manual revert, see below. In addition, the Pi While scrolling, decorative animations pause. Wall settings sections skip drawing content far off screen (`content-visibility`). This is not applied to short music lists: CI showed that an estimated row height made the fixed 1280×400 pages appear to overflow. No setting or behaviour changes. |
| Organise the settings menus better | Six tiles (the owner's choice): Playback (playback, video), Audio & DSP (DSP, room measurement), Display & skins (display, appearance, presence), Connections, Updates (its own tile) and Device (status, sensors, date & time, language, security, developer). |
| The default look should be clean; keep this widget look as a skin option; large previews | A new preference `nowPlayingLook` defaults to `clean`: Now Playing without the widget strip. This also applies to existing devices after the update. "With widgets" is chosen under Display & skins → Appearance → Skins, followed by Save. The skin dropdown is replaced by large drawn previews: a mini Now Playing in each skin's own colours, at least 380×230 px. |
| Search: more than suggestions, filter results | After "Done typing", search shows a result list of 12 per page. Filter chips narrow it: All results, Songs, Artists, Albums, Playlists, Radio. The server searches only the chosen kind; library browsing keeps its pages of 3. The page label is translated. |

## Update path

The changed host files are `deploy/ota/update.mjs` and `deploy/ota/verify-tree.mjs`, both existing updater files, so the installed 3.17.5 planner chooses update-tools. The changed shared files (`wall.js`, `interface.js`, `power-status.js`, `update-notice.js`, `search-suggest.js`) are not manager dependencies; this was checked on a built bundle. With appliance updates on, 3.17.5 installs this in one attempt.

## GPU: risk and manual revert

`--disable-gpu` was added in 3.16.1 against v3d ring-buffer hangs, which could freeze the screen. If the screen freezes or flickers after this update, SSH still works. This command restores software drawing until the next update:

```
sudo sed -i 's/ --kiosk \\$/ --kiosk --disable-gpu \\/' /opt/daw-one/kiosk.sh && sudo systemctl restart daw-one-kiosk.service
```

A permanent revert needs a release with `KIOSK_GPU=false`.

## Offered separately

- A notice after an unexpected restart could help diagnose the power and storage faults.

## Validation

See the release history entry.
