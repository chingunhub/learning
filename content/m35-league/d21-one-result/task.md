---
title: "Drill: settle a rated duel"
kind: forge
workspace: multiplayer
env: node
summary: "Compare a result with what the ratings predicted. Make the update symmetric, save both records together and stop duplicate finish events from paying twice."
focus: ["src/rating.js"]
parts:
  - { title: "Estimate the score", file: src/rating.js, symbol: expected }
  - { title: "Check the result", file: src/rating.js, symbol: settleRatings }
  - { title: "Transfer points", file: src/rating.js, symbol: settleRatings, cue: "Transfer one signed" }
readonly: ["preview.js","court.js","ratings.js"]
preview: preview.js
needs: ["m35/l21-one-result"]
---

Write `expected(a, b)` and `settleRatings(room, roster)` in `src/rating.js`. The roster is a Map from seat ID to the profile objects from the previous drill.

### 1. Estimate the score

`expected` returns the first player's estimated share, `1 / (1 + 10 ** ((b - a) / 400))`.

### 2. Check the result

Return `null` if the room isn't ranked, isn't in `'result'`, already has `paid`, or lacks `room.world.match.outcome`. Require two distinct profile objects. Require a winning ID belonging to this room or `null` for a draw. Leave rejected rooms alone.

### 3. Transfer points

- Determine the left player's `score`, either 1, 0.5 or 0. Use both original ratings for the prediction.
- Compute `32 * (score - expected)`, round its magnitude and restore its sign. Use positive zero for no change.
- Mark `room.paid = true`. Add this integer `delta` to the first profile, subtract it from the other and increment the correct `won`, `lost` or `drawn` count for **each**.
- Return `{ names, score, delta, ratings }` with the two display names and two new ratings in seat order. The host will save these values and the profiles.

Play one ranked and one casual game in Play. Check which produced a new row in **Recent ranked games**.

## Hints

### The favourite has the lower chance

For a stronger opponent the exponent is positive. Check that A gets less than a half in that case.

### An unfinished game looks like a draw

The outcome object can be missing, or it can exist and hold a `null` winner. A missing outcome has no score.

### Ratings drift apart after rounding

Use `Math.sign(raw) * Math.round(Math.abs(raw)) || 0` once. Avoid a second rating calculation after updating either player.
