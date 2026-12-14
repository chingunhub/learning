---
title: "Drill: give each piece one driver"
kind: forge
workspace: modes
env: node
summary: "Run a queue of scheduled moves, recover from a refused input and hand a live piece from CPU to player and back."
focus: ["src/pilot.js"]
parts:
  - { title: "Discard a plan", file: src/pilot.js, symbol: forget }
  - { title: "Hand over control", file: src/pilot.js, symbol: control }
  - { title: "Start a plan", file: src/pilot.js, symbol: arm }
  - { title: "Run due commands", file: src/pilot.js, symbol: drive }
readonly: ["preview.js"]
preview: preview.js
needs: ["m27/l15-take-over"]
---

Write the local driver in `src/pilot.js`. `src/roster.js` shows the initial state of a seat. These functions mutate that seat.

### 1. Discard a plan

`forget(seat)` sets `program` to null and increments `version`.

### 2. Hand over control

`control(seat, human)` calls `letGo(seat.game)` and `forget`. Set `seat.human` to the supplied boolean, empty `commandQueue` and clear `tactic` to null. Don't move the piece.

### 3. Start a plan

`arm(seat, pick, ms, roll)` returns false for a human, a topped-out game, a busy seat or a missing or empty decision. A route must end in `'drop'` or `'release'`. Otherwise compute `tempo(seat.pps, pick.style, roll)` and use `schedule`. Store `{ pick, steps, index: 0 }` in `seat.program` and return true.

### 4. Run due commands

`drive(seat, ms)` ignores human, idle and topped-out seats. Run **all** commands due by `ms` in order. Advance the index once per attempt.

- `'activate'` presses the Zone button only while inactive. Continue with the route.
- `'release'` presses it only while active. Forget the plan and return `null` for the resolver.
- For other inputs use `command(seat.game, key)`. On failure forget the route and stop. Return `null` if the spawn is blocked, otherwise `undefined`.
- On a successful drop, set `seat.tactic` to `pick.intent` or null and `seat.last` to the pick. Forget the route. Return the actual note from `command`.

With nothing to resolve, leave the return value undefined.

## Try it in Play

Choose **Hidden triple** at quarter speed. Press **Take over** just after the hold, move the T, then use **Hand back**. Does the CPU continue the old script or find a route from your new pose?

## Hints

### There is no plan to execute

Use `pick?.moves?.length` to reject an absent route. The last element is `pick.moves.at(-1)`.

### An input runs twice

Keep a local name for the current program. `const { key } = p.steps[p.index++]` reads the command and advances once.

### The bot keeps moving after a refusal

Return immediately after a refusal, release or drop. Only the last of these commits intent.
