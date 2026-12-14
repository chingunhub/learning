---
title: "Drill: rotate and redirect attacks"
kind: forge
workspace: modes
env: node
summary: "Choose living rivals with a circular order, then make different strategies compete for priority."
focus: ["src/target.js"]
parts:
  - { title: "Find live rivals", file: src/target.js, symbol: aim, cue: "Collect live" }
  - { title: "Honour a pin or cycle", file: src/target.js, symbol: aim, cue: "Honor a living" }
  - { title: "Rate the targets", file: src/target.js, symbol: aim, cue: "Find the highest" }
readonly: ["preview.js","aim.js","src/modes.js"]
preview: preview.js
needs: ["m28/l20-pick-a-rival"]
---

Implement `aim(seats, i)`. Return a seat index. Return `-1` for a missing or eliminated sender or when no opponent survives. Leave every seat and packet untouched.

### 1. Find live rivals

Collect other living seats clockwise, starting just after `i` and wrapping once.

### 2. Honour a pin or cycle

If a rival's `id` matches `seats[i].pin`, return that live index. Index zero is a real destination.

Otherwise rotate the list to the left by `Math.floor(me.placed / 3)` places, wrapping through the surviving list.

### 3. Rate the targets

Select using `me.mode`. For `'leader'` maximise `stats.sent`. For `'spread'` minimise `waiting(rival.pending)`. For `'return'` maximise rows in **your** pending queue whose `from` equals the rival's id. For `'cycle'` or an unknown policy, take the first.

Break all ties by this rotated order.

Watch the destination in **Play** as you advance three drops or change seats.

## Hints

### Targets wrap around to me

Loop over offsets from 1 up to, but excluding, `seats.length`. `(i + offset) % seats.length` is an original seat index.

### I cannot target seat zero

`find` returns `undefined` when no candidate matches. Test that explicitly because `0` is a valid index.

### A tie changes the order

`list.slice(k).concat(list.slice(0, k))` rotates without changing the input. Reduce with `>` to preserve the earlier choice.
