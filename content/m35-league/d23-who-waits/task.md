---
title: "Drill: widen a ranked search"
kind: forge
workspace: multiplayer
env: node
summary: "Turn two conflicting goals into a matching policy. Let the oldest eligible player choose the closest acceptable opponent as both search ranges expand."
focus: ["src/ladder.js"]
parts:
  - { title: "Widen the range", file: src/ladder.js, symbol: radius }
  - { title: "Pair two players", file: src/ladder.js, symbol: pairRanked }
readonly: ["preview.js","court.js","matchmaking.js"]
preview: preview.js
needs: ["m35/l23-who-waits"]
---

Finish the two pure functions in `src/ladder.js`.

### 1. Widen the range

`radius(ms)` uses **elapsed** waiting time. Return 50 for a new player, add 50 per complete 1500 ms and return `Infinity` at or after 9000 ms. Count negative time as zero.

### 2. Pair two players

`pairRanked(line, now, allowed)` reads an ordered array of `{ id, since, rating }`. Times are in milliseconds. Return `[firstId, opponentId]` or `null` without changing any entry or its place.

Consider each player from the front. Never pair an ID with itself or a pair that `allowed(firstId, opponentId)` refuses. The absolute rating gap must fit **both** current radii, including equality.

Among opponents for that player choose the smallest absolute difference, keeping the earlier one on a tie. As soon as a player has a choice, return their pair. Don't allow a closer match further down the line to take precedence.

In Play, join as a guest in one window and enter Ranked in the other. Verify the queues are separate, then sign in and try a rated duel.

## Hints

### Partial waits change the range

Use `Math.floor` to count only complete intervals. Return infinity before doing the finite calculation.

### The oldest player gets skipped

Use an outer loop for waiting order. Start each inner loop with no candidate and a best distance of `Infinity`.

### Equal distances change the pairing

Use `gap <= range` to allow the edge. Use `gap < bestDistance` to keep a tied earlier player. Return after the inner loop finds the first player with a match.
