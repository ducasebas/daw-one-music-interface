# GUI 3.29.12 SETTINGS — play along stops and joins in one step

Candidate `2026.12.18-settings.13`, cache 129, based on published 3.29.11 (main `fad0ff2`). Light path against `tests/fixtures/ota-3.28.3`.

Changes `src/PlayAlong.jsx`, `server/multiroom.js` and `shared/multiroom.js` (not host files; the room service last changed on the light path in 3.28.10), with version, locales, tests and docs. No host, `deploy/ota` or dependency changes.

## Request

On 18 December 2026 the owner reported that 3.29.11 answered Play along with "The room change could not be confirmed".

## Cause

3.29.11 sent a separate confirmed `pause` for TuneBox before joining. The server gives a pause 1.5 s to show as not playing in Music Assistant, and fails with that message otherwise. With TuneBox's own player this read-back can be slow or stay on "playing", so the join was never sent.

## Change

The `join` action takes `stopOwn: true` (only `true` is accepted). When TuneBox plays its own music outside a group, the server checks the target as if TuneBox were idle, checks the local volume, sends `players/cmd/stop` for TuneBox, waits up to 3 s for it to stop (without failing), then sends the membership command and confirms the join as before (8 s). The Play along question sends one request. Every other condition, the volume check and the leader's volume are unchanged.

## Validation

- `tests/multiroom.test.js`: stop then join in one request; a player that keeps reporting playing still joins after the wait; an idle TuneBox sends no stop; `stopOwn` accepts only `true`; without it a playing TuneBox still cannot join.
- `tests/browser/release-3-29-12.spec.js` (replaces the 3.29.11 spec): one `join` with `stopOwn`; an unconfirmed join keeps the dialog with the reason; an idle TuneBox joins without `stopOwn`.
- Behaviour with the owner's real Music Assistant rooms is for the owner to confirm.
