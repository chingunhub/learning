---
title: "Drill: record and edit a real match"
kind: forge
workspace: multiplayer
env: node
summary: "Build a replay from the sparse record of an actual duel. Seek backwards, remove a tick of inputs and trace the first visible consequence in two copies."
focus: ["src/record.js"]
parts:
  - { title: "Record a disconnect", file: src/record.js, symbol: record, cue: "function lost(" }
  - { title: "Write one tick", file: src/record.js, symbol: record, cue: "function write(" }
  - { title: "Replay to a tick", file: src/record.js, symbol: watch }
readonly: ["preview.js","court.js","recorder.js","replayDesk.js","replay.css"]
preview: preview.js
needs: ["m34/l18-first-disagreement"]
---

Write two closures in `src/record.js`. The supplied viewer requests a tape only after the match ends.

### 1. Record a disconnect

In Node, `record(room, seed)` returns `{ lost, write, read }`. It holds `{ seed, rule:room.rule, ticks:0, actions:[] }`. `lost(index)` remembers a disconnected seat once until the next tick.

### 2. Write one tick

`write(tick, keys)` updates `ticks` every time. Append `{ tick, keys, resets }` only when a key or a reset exists. Make a new keys array with `null` for absent inputs and a new array of the remembered indices in insertion order. Clear pending resets. `read()` returns an independent copy.

### 3. Replay to a tick

In the browser, `watch(tape, omit = -1)` returns `seek(tick)`. Start a fresh `round` using the provided two anonymous players and the recorded seed and rule. Keep the world and next action index between calls.

1. Round the requested tick down and clamp it to `0..tape.ticks`. If going backwards, rebuild the world and reset the index.
2. Until you reach the destination or an outcome, look for an entry at `world.ticks + 1`. With no entry use empty inputs.
3. For a matching entry, call `letGo` and empty `seat.commandQueue` for each reset seat. Use the entry's keys unless its **zero-based action index** equals `omit`. Move the index past it even when omitted.
4. Call `advance(world, tickMs, () => inputs)` for every tick. Return the working world. Never change the tape.

Play a match, finish it and check the replay. Remove a tick, switch seats and seek backwards. Return to the original result.

## Hints

### Which ticks deserve an entry?

A Set is enough for `lost`. `keys.some(Boolean)` counts a space as an input. Make a separate keys array with `keys.map(k => k ?? null)`.

### A seek skips one command

Keep `index` outside `seek` next to the world. Increment it only after reading a matching entry. A reset-only tick counts too.

### Seeking past the end hangs

Check `!world.match.outcome` in the loop condition. Advancing a finished game will never change its tick count.
