---
title: "Drill: measure a noisy connection"
kind: forge
workspace: multiplayer
env: node
summary: "Match pongs to pings by ID. Measure round trips on one clock and show typical delay without hiding spikes."
focus: ["src/latency.js"]
parts:
  - { title: "Time a ping", file: src/latency.js, symbol: meter, cue: "function ping(" }
  - { title: "Measure one reply", file: src/latency.js, symbol: meter, cue: "function reply(" }
readonly: ["preview.js","court.js"]
preview: preview.js
needs: ["m31/l3-round-trip"]
---

Build `meter()` with two methods, `ping(now)` and `reply(message, now)`. The caller supplies times in milliseconds. Each meter owns its own state.

### 1. Time a ping

Start IDs at 1 and increase by one each time. Remember the sending time and return `{kind:'ping', id}`. Limit the Map to twelve pending pings. Evict the oldest unanswered one when necessary.

### 2. Measure one reply

For any message except a `pong` with a known ID, return `null`. A pong spends its ID once. Ignore a negative or non-finite elapsed time by returning `null` after spending the ID.

Keep the last **nine** valid round trips in completion order. For each valid reply, return:

- `ms`, the new elapsed time.
- `median`, including the mean of the middle pair for an even count.
- `spread`, the difference between the maximum and minimum.
- `samples`, an independent copy in arrival order.

Keep the exact numbers. The viewer handles rounding. In Play, watch how one sudden delay affects the three readouts.

## Hints

### The waiting list grows forever

A Map iterates in insertion order. `pending.keys().next().value` is the oldest key still in it.

### I lose the first round trip

Check `pending.has(id)`. Zero is a perfectly good sending time. Delete the key when you process a matching pong.

### Finding the middle of an even sample

For n observations, indices `Math.floor(n/2)` and `Math.floor((n-1)/2)` choose the right pair even if both point to the same value.
