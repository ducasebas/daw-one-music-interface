# GUI 3.17.6 · TIDY: scope

Release `2026.11.29-tidy.1`, service-worker cache 79, on top of GUI 3.17.5 (RESTART FIX, `e931b5d`). This is the owner's list of 29 November 2026. Publishing needs the owner's separate approval (see `AGENTS.md`).

| Owner request | Change |
|---|---|
| Header larger, open/close button too | The wall header goes from 96 to 112 px. Navigation buttons are 96 px tall, with 42 px icons and 18 px labels. The brand is 25 px and the clock 28 px. The pull tab goes from 112×22/30 to 168×36/40 px, with a 30 px chevron. Every skin still fits in both languages (`flow-header.spec.js`). |
| Radio button not pretty; move to the header | On the wall, "Start song radio" is a header icon next to the status icons. It appears only when Music Assistant can start a radio for the current song. The large greyed button next to the visualizer is gone. The confirmation dialog is unchanged. |
| Remove unnecessary files | In the repository, the six concept images move from the root to `design/references/`, and the stale `AGENTS.md` "Current state" block is condensed. On the Pi, after a successful install the updater keeps only the running release and the previous one, where it used to keep two extra spares. It also deletes the downloaded archive (about 20 MB) once it has been extracted. |
| Notifications stay after updating | "Update installed" now clears when the notification tray is closed, or after two hours (it used to stay 24 h). An offer of a different release replaces an old outcome. A failure stays while that same release is still on offer. The "Newsletter" placeholder is removed. |
| Power notice more streamlined, only below 90 W | There is one power notice. It warns only below 90 W, or below a lower requirement the owner chose. A 90 W supply after an earlier 100 W contract no longer warns. The explanation of a drop (including the 3 A cable hint) is folded into that single notice. Sensors still compares against the full requirement. |
| Scrolling is jerky | The Pi draws without a GPU. While scrolling, decorative animations pause. Settings sections and long lists skip drawing content far off screen (`content-visibility`). No setting or behaviour changes. |
| Search: more than suggestions, filter results | After "Done typing", search shows a result list of 12 per page. Filter chips narrow it: All results, Songs, Artists, Albums, Playlists, Radio. The server searches only the chosen kind; library browsing keeps its pages of 3. The page label is translated. |

## Update path

The changed host file is only `deploy/ota/update.mjs`, an existing updater file, so the installed 3.17.5 planner chooses update-tools. The changed shared files (`wall.js`, `interface.js`, `power-status.js`, `update-notice.js`, `search-suggest.js`) are not manager dependencies; this was checked on a built bundle. With appliance updates on, 3.17.5 installs this in one attempt.

## Not addressed, offered separately

- The likely root cause of jerky scrolling is software drawing without a GPU. Re-enabling the GPU would need a separate, reversible test, and it changes `kiosk.sh`, which goes through system maintenance.
- A notice after an unexpected restart could help diagnose the power and storage faults.

## Validation

See the release history entry.
