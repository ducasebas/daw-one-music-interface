# GUI 3.29.11 SETTINGS — play along stops TuneBox's own music first

Candidate `2026.12.18-settings.12`, cache 128, based on published 3.29.10 (main `4f80f42`). Light path against `tests/fixtures/ota-3.28.3`.

Only `src/PlayAlong.jsx` changes, with version, locales, tests and docs. No server, host, `deploy/ota` or dependency changes.

## Request

On 18 December 2026 the owner reported 3.29.10 as a great update and asked for a hotfix: the Play along question said "TuneBox is playing its own music. Stop it first, then play along." and stayed silent: "doe dat automatisch, nu blijft het stil".

## Change

When the only thing in the way is TuneBox's own music (not in another group, control enabled, a compatible playing room), the Play along question now offers **Join** with the note "TuneBox stops its own music first, then joins." Confirming sends the existing confirmed `pause` for TuneBox, waits for the server to confirm it, and then sends the existing confirmed `join` with the fresh room state. The volume check and every other condition are unchanged. If the pause cannot be confirmed, nothing is joined and the reason shows.

## Validation

- `tests/browser/release-3-29-11.spec.js` (replaced by `release-3-29-12.spec.js` in 3.29.12): pause then join, in that order with the fresh revision; a failed pause joins nothing and shows the reason.
- `release-3-29-1`, `startup-join` and `multiroom` browser specs still pass.
- Behaviour with the owner's real Music Assistant rooms is for the owner to confirm.
