# GUI 3.30.4 · LIKES

Candidate `2026.12.27-likes.6`, cache 134, based on published 3.30.3 (main `f38ca2c`). Light path. Approved on 27 December 2026 (see the release history).

Asked what to build next, the owner chose "Wachtrij herschikken" and added "En een betere shuffle die via ma loopt" on 27 December 2026.

## Moving waiting songs

- Every waiting song in the TuneBox queue has **up** and **down** buttons. They send the new playback event `queue-move` (`shift` −1 or 1) with the control target. With Music Assistant this becomes one `player_queues/move_item` for that queue item.
- The playing song and anything Music Assistant already buffers (`index_in_buffer`) keep their place. A move into or out of that part is refused with a plain message. The same group-leader rule as removing applies.
- Owner phones get the same buttons through `POST /api/remote/queue` (`up`, `down`). Guests see them greyed and the server answers `owner-only`.

## Balanced shuffle

- **Shuffle the queue** on TuneBox and on owner phones sends `queue-shuffle`. TuneBox reads up to 500 waiting songs after the buffered one (`player_queues/items`), works out a balanced order (`shared/queue-order.js`) and writes it with `player_queues/move_item`. It only moves existing items: nothing is added, removed or resolved again, and radio and Keep playing stay as they are. To keep it quick it places the next 100 songs; the rest keep their order after them.
- The order: each artist's songs are spread evenly over the list (random start, small jitter), albums alternate within an artist, and a repair pass separates remaining same-artist neighbours. The last 50 songs heard on TuneBox go to the back (kept in memory until a restart).
- The simulator moves and shuffles its own queue the same way.

No `deploy/` or host files change. `server/ma-transport.js` is untouched; the new commands go through its existing generic `command`. The light-path fixture stays `tests/fixtures/ota-3.28.3`.

## Validation

- `tests/queue-order.test.js`: every song kept once, no same-artist neighbours over 20 seeds for 4 artists × 6 songs, albums alternate, recent songs last, front moves, `move_item` calls and refusals (current, buffered, last, invalid shift), shuffle reads after the buffered item and only moves, simulator.
- `tests/remote-control.test.js`: guest `up` and `shuffle` get 403.
- Browser `release-3-30-4`: wall move and shuffle in the simulator (current song stays, same songs), owner phone calls, guest greyed. Related browser suites pass.
- Not tested against a real Music Assistant: the speed of many moves on a long queue and the buffered-item rule on the owner's version.
