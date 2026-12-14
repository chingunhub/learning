---
title: "Drill: remember how the piece arrived"
kind: forge
workspace: rivals
engine: blockfall
libraries: { cpu: blockfall-cpu }
env: node
summary: "Carry evidence of a turn or kick through a route. Ask the engine what kind of spin it would award."
focus: ["src/evidence.js"]
parts:
  - { title: "Move once", file: src/evidence.js, symbol: advance }
  - { title: "Follow a route", file: src/evidence.js, symbol: trace }
readonly: ["preview.js","arena.js","viewer.js","replay.js","arena.css"]
preview: preview.js
needs: ["m20/l1-method-of-arrival"]
---

Work in `src/evidence.js`. The starting pose is legal. Treat the grid, moves and previous states as read-only. These routes concern one piece. We'll add hold at the boundary between turns.

### 1. Move once

Implement `advance(grid, before, input)`. A state has `{ piece, turned, kicked }`. Only a drop adds a `spin` property.

- For `left`, `right`, `down`, `cw`, `ccw` and `half`, use `move` on a scratch game. Return `null` if it refuses the input, including an unknown command.
- On success return the new pose and the two booleans. Read `lastTurn` and `lastKicked` from the scratch game. A move with no turn always has `kicked: false`.
- For `drop`, use `dropDistance` and place a copy that many rows lower. A positive distance erases both flags. Zero preserves them. Add `spin` using `spinKind(grid, piece, turned, kicked)`.

### 2. Follow a route

Implement `trace(grid, piece, moves)` by starting both flags at `false` and passing the state from one call to the next. Return the final state. Return `null` on a failed input, a missing final drop, or any earlier drop.

## Try it in Play

Select **Same four cells**. Compare A and B at the last drop. The headline is your result. The small amber readout comes from the original engine. Use the back button until you find the move that changed the evidence.

## Hints

### One trial changes the next

Make a new trial for every input. You need `grid`, `piece: before.piece`, `lockTimer: 0` and `lockResets: 0`.

### A side step counts as a kick

`turned && trial.lastKicked` gives a boolean even when a slide didn't set the second field.

### Moves continue after the landing

Check `moves.at(-1)` before the loop. If the previous state already carries a spin result, you can't take any more inputs.
