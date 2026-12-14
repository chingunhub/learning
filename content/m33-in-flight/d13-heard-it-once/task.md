---
title: "Drill: filter repeated effects"
kind: forge
workspace: multiplayer
env: node
summary: "Capture a short ordered history of real landings. Make a clear feel immediate without playing its sound twice on a network correction."
focus: ["src/feedback.js"]
parts:
  - { title: "Keep recent events", file: src/feedback.js, symbol: history }
  - { title: "Play each event once", file: src/feedback.js, symbol: receiver }
readonly: ["preview.js","court.js","effects.js"]
preview: preview.js
needs: ["m33/l13-heard-it-once"]
---

Implement both ends of the effect stream in `src/feedback.js`.

### 1. Keep recent events

`history(limit = 8)` returns `{ push, read }`. Each call to `push(hits, seats)` processes its ordered hits. Append `{ id, hit, burst }` for each. Start at ID 1, keep counting after trimming and retain at most the most recent `limit`. The limit is a positive integer.

`burst` is `seats[hit.from].lastBurst` only if it exists **and** its `at` equals `hit.at`. Otherwise use `null`. These are immutable records. `read()` returns a fresh array, oldest first.

### 2. Play each event once

`receiver()` returns `play(number, events, emit, quiet = false)`. Each round has a positive number. Ignore older rounds. On a newer round start again at event zero. For each event beyond the last seen ID, mark it seen and call `emit(event)` exactly once unless quiet. Quiet pictures still move the marker.

Try two Crossfire drops at almost the same time. Open a new room afterwards to check that the first sound can play again.

## Hints

### An old event number comes back

Keep the next ID independent from the number of stored entries. Appending one then shifting once is enough to stay within the limit.

### The wrong hit carries the Zone effect

A seat can still remember its previous Zone. Compare the timestamps before deciding which hit should carry that burst.

### A new round replays old sounds

The function returned from `receiver` closes over two numbers. Compare the round number first, then compare IDs inside the loop.
