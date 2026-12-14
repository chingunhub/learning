---
title: "Drill: find reachable landings"
kind: forge
workspace: blockfall-cpu
env: node
summary: "Use breadth-first search to return landings with replayable input paths."
focus: ["src/search.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m11/l4-reachable-drops","m10/l3-choose-a-move"]
---

Implement `reachableDrops(grid, start)` in `src/search.js`. Return `{ piece, moves }` for **every distinct reachable grounded landing**. Preserve the input grid and piece.

- Start from the given pose. Reject a colliding start or an origin above row −4 with `[]`. Keep every visited origin at row −4 or below it on screen (numerically `row >= -4`).
- Expand the supplied `STEPS` using `afterInput(grid, piece, input)`. It returns the next legal pose or `null`. It handles unit moves, both quarter turns, and half turns with their kicks.
- Identify a visited pose by its row, column and rotation. Identify a reported landing by `landingKey(piece)`. A landing is grounded when one more down input fails.
- Give each result a legal route ending in `'drop'`. Any route that replays to those four cells is fine. Emit each landing once. Keep searching from grounded positions.

An empty well offers 9 distinct square landings, 17 bar landings, and 34 T landings. Select **Ledge**. The right well shows the target while **Step input** plays your route one button at a time.

Then try **Kick slot**. The S can fill all four missing cells in the bottom two rows. Watch its origin move sideways or down when a rotation needs a kick.

In **Half-turn pocket**, the J can reach the highlighted landing only if your search tries the half turn. Step through the route and compare its final cells in both wells.

## Try it in play

Choose **Kick slot**. **Play route** animates every input that your search returned. Pause it and scrub the input bar. The dashed trail follows the centre of the moving piece. Which button takes it under the roof? Try **Half-turn pocket** next. Can you identify the last grounded pose before drop?

One important limitation remains. Two routes to the same occupied cells need only one entry for this drill. When a bot wants a spin bonus, the final input matters too. Save that observation for the advanced arena.

## Hints

### The search runs forever

Mark a pose as visited when adding it to the queue. Include the row bound so upward kicks stay in finite space.

### I cannot find the target below the ledge

Allow a down input from intermediate positions. Reaching the floor makes a pose reportable, and it can still have neighbors.

### I get four times as many squares

The exploration key knows about rotation. The output key knows which four board cells end up filled. Use both.

### Replaying my route lands on the roof

Follow the parent links from the grounded pose, reverse that list once, then append the drop. Keep down inputs that occurred before a later slide or turn.
