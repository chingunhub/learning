---
title: "Drill: replay unconfirmed inputs"
kind: forge
workspace: multiplayer
env: node
summary: "Reuse your CPU simulator to move the drawing ahead of the network. Correct it from each new picture and stop at moves whose outcome you cannot know."
focus: ["src/predict.js"]
readonly: ["preview.js","court.js"]
preview: preview.js
needs: ["m33/l12-prediction"]
---

Write `predict(before, pending)`. `before` has `grid, piece, hold, next, canHold, stopAtLock, over`. The preview already restored colours and shapes. Return a fresh view, with unrelated fields preserved. Don't change either argument or play any effects.

Start with a shallow copy. With no active piece or a finished game, stop there. Otherwise read the keys in order.

1. Use the supplied `steps` table and `afterInput(grid, piece, action)` for motion. A failed step leaves the pose where it was. Ignore releases and unknown keys.
2. For `'c'`, take `turnOptions(view)[1]` if present. Adopt its piece, hold and next. Spend `canHold`.
3. For `' '`, stop if `stopAtLock` is true or the queue is empty. Otherwise call `simulateDrop(grid, piece)`. If it fails or clears rows, **stop before the drop**. Do the same if the piece from `createPiece(view.next[0])` would collide on the new grid.
4. A safe drop uses the simulated grid and fresh piece, consumes one preview and restores `canHold`. Keep going.
5. Stop at `'v'`. A stop returns your work so far, ignoring all later keys.

`stopAtLock` covers incoming garbage and an active Zone. In **Play** try both a delayed move and a delayed clear.

## Hints

### The last confirmed state changes

`view = { ...before }` is enough as long as all deeper changes use fresh values. The CPU helpers already return new objects.

### Can I still predict the next move?

In a `for...of` loop use `continue` when a move failed. Use `break` when even the piece for the next move is uncertain.

### The preview guesses beyond a clear

Simulate first. Commit `hit.grid` only after checking `hit.cleared` and `collides(hit.grid, piece)`. A legal hold with no piece stored consumes one preview too.
