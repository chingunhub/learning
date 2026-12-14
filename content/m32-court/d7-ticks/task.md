---
title: "Drill: give both players one clock"
kind: forge
workspace: multiplayer
env: node
summary: "Advance both wells together in fixed time steps. Compare two attacks in the same tick with two attacks one tick apart."
focus: ["src/round.js"]
parts:
  - { title: "Start a human match", file: src/round.js, symbol: round }
  - { title: "Spend whole ticks", file: src/round.js, symbol: advance }
readonly: ["preview.js","court.js","clockBench.js"]
preview: preview.js
needs: ["m32/l7-ticks"]
---

Implement `round(room, seed)` and `advance(world, elapsed, read, done)`.

### 1. Start a human match

Map `room.players` to teams with the same IDs, faces `'master'` and `'perfect'` in seat order and `human:true` for both. Pass them to `roster(teams, seed, useZone)`. Enable Zone only for `'Zone'`. For `'Crossfire'`, call `prepare(seat.game, 'Four')` on both seats.

Return `{ match, carry:0, ticks:0 }`.

### 2. Spend whole ticks

Ignore a non-finite, zero or negative elapsed time and a finished match. Otherwise add at most 200 ms to carry, preserving the remainder already there.

For each whole 20 ms tick, subtract the cost and increment `ticks`. Call `read(ticks)` once to get a pair of keys. Pass both to `step(match, tickMs, keys)`. Collect the events in order and call `done(ticks, events)` with that tick's results, even when there were no locks.

Stop immediately after a result ends the match. Return a flat list of all events from **this call**. No ticks means an empty list.

Press **Drop A** and **Drop B**, then **+20 ms**. Try again with a tick between the drops.

## Hints

### The two bags diverge

The roster already gives each player a separate random stream using the same seed. Don't seed the second board differently.

### A slow frame skips a tick

Use a while loop with two conditions. There must be enough time in carry and no match outcome yet.

### I see nested arrays of hits

Call `read` inside the loop. Use `hits.push(...events)` so two ticks don't produce a nested array.
