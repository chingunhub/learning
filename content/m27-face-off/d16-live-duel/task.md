---
title: "Drill: play until the last board falls"
kind: forge
workspace: modes
env: node
summary: "Advance two independent players through the same slice of time. Make automatic releases fair even on the very last millisecond."
focus: ["src/duel.js"]
parts:
  - { title: "Advance time", file: src/duel.js, symbol: step, cue: "Guard the clock" }
  - { title: "Resolve a batch", file: src/duel.js, symbol: step, cue: "function apply(" }
  - { title: "Expire overdue Zones", file: src/duel.js, symbol: step, cue: "Expire all overdue" }
  - { title: "Move each player", file: src/duel.js, symbol: step, cue: "Advance each living" }
  - { title: "Declare the outcome", file: src/duel.js, symbol: step, cue: "Decide the result" }
readonly: ["preview.js","faceoff.js","src/inputPhase.js","src/matchView.js","src/match.css"]
preview: preview.js
needs: ["m27/l16-live-duel"]
---

Finish `step(match, dt, keys = [], ask = think, target = opposite)`. It mutates the live match and returns a fresh array of receipts. `roster` gives you seats with clocks, controls and empty Zones. The default opponent is the other seat.

### 1. Advance time

Return `[]` without any work if paused or finished. Otherwise add `dt` once to `match.ms`.

### 2. Resolve a batch

Write a small local helper to apply a batch of `{ from, to, note }` turns via `frame(seats, turns, ms, resolve)`. Choose `resolveZone` for a seat with `useZone`, `settle` otherwise.

For each result look up its turn **by sender**, increment that seat's `placed` only for a landing, then append `{ ...result, note, at: ms }`. A null note is still a turn.

### 3. Expire overdue Zones

Skip eliminated seats. Collect active Zones where `timeLeft(seat.zone, ms)` is zero. Call `forget(seat)` and submit each as a null turn. Use `target(seats, i)` for every destination. Apply this batch before processing any inputs.

### 4. Move each player

- Call `humanTurn(seat, ms, dt, keys[i])` for a human. Keys are indexed by **seat**, even if only one person plays.
- For a bot with no program call `ask(seat, ms)`. A pick goes into `arm(seat, pick, ms, seat.tempoRandom())`. An explicit `null` means no legal move, so mark `seat.game.over`. An `undefined` answer means the search is still running.
- Run `drive(seat, ms)` on bot seats. As in the previous drill, a result other than `undefined` belongs in the next batch.

Apply the second batch.

### 5. Declare the outcome

Set `match.outcome` using `verdict(seats)` and return all receipts. **Play** lets you watch, join or step a real match. Press V to spend a charged Zone or release it early.

## Hints

### Where do the hits go?

Inside a nested helper, you can refer to the local `hits` array and `ms`. Pass a function as the fourth argument to `frame` so it can choose the correct resolver for each seat.

### The wrong player gets the result

Use `turns.find(turn => turn.from === result.from)`. A result's position in the array can change when the frame sorts the turns.

### Waiting for a plan or out of moves?

Test the two kinds of waiting independently. `if (pick === null)` means a CPU is out. `if (note !== undefined)` includes a deliberate release.
