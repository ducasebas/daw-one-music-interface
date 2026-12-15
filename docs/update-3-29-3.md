# GUI 3.29.3 SETTINGS — Now Playing alignment

Candidate `2026.12.15-settings.4`, cache 120, based on published 3.29.2 (main `b1a5925`). Light path against `tests/fixtures/ota-3.28.3`: only `src/scale-3-29-2.css`, version, tests and docs change.

## Request

On 15 December 2026, after 3.29.2 was published, the owner asked: "uitlijning van now playing is niet helemaal correct, heb je dat gezien?"

## Cause

3.29.2 made the header 124 px instead of 112 px, but the default (overlay) header layout kept its fixed 134 px top for the page (`src/flow.css`, 112 + 22). Now Playing therefore started 10 px below the header line instead of 22 px, and in the widgets look the open-header pull (40 px, starting at the header's bottom line) covered the corner of the source chip.

## Change

- The overlay layout's page top follows the header height: `calc(var(--bar-head) + 22px)`, the same 22 px gap as in 3.29.1.
- With the header shown, the pull sits on the header's bottom line (`top: bar-head − 18 px`) instead of below it, so it never covers Now Playing.
- With the header collapsed nothing changes: the track sits where it did in 3.29.1 (within 3 px).

## Not changed

- The footer status line and the player bar layout (both unchanged since 3.27.4 / 3.29.2).
- No server, host payload or updater files.

## Validation

- New browser test in `tests/browser/release-3-29-2.spec.js` for the clean and widgets looks: Now Playing starts 20–24 px below the header and no visible pull overlaps the cover, track or source chip. Without the fix it fails (gap 10 px), and with the old pull position it fails in the widgets look (overlap with the chip).
- Results of the full local runs are recorded in the release history.
