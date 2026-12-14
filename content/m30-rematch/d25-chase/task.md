---
title: "Drill: build the approach and prove the kick"
kind: forge
workspace: rivals
env: node
summary: "Keep a narrow band of promising futures. Turn the final forecast back into a board and ask the original movement search to earn the clear."
focus: ["src/chase.js"]
parts:
  - { title: "Verify the turn", file: src/chase.js, symbol: prove }
  - { title: "Set the limits", file: src/chase.js, symbol: chase, cue: "Remember the real" }
  - { title: "Trace or expand", file: src/chase.js, symbol: chase, cue: "Scan a level" }
readonly: ["preview.js"]
preview: preview.js
needs: ["m30/l25-chase"]
---

Implement `prove` and `chase` in `src/chase.js`. Work on them in that order.

### 1. Verify the turn

For `prove(rows, height, size)` unpack bottom-first masks into a grid of `height` rows, ten cells each, with `null` for air. Spawn a T, disable hold and use `offers` with `skySearch`. Return the first full spin clearing exactly `size` rows, or `undefined`.

### 2. Set the limits

`chase(view, roots, size, depth = 5, width = 14)` returns `null` when no plan is found. Consider only **non-clearing** setup placements. Reserve five rows at the top of the board. Skip the search if there is no T anywhere in sight.

Start at depth one with `rootState(view, move)` for every eligible first offer. At each depth, let `left` be the remaining setup moves after this one.

- Reject stacks above the ceiling. If T isn't held, find its first preview index at or after `node.index`. It must exist and be at most `node.index + left + Number(!node.hold)`.
- Reject a missing pocket or `missing > 4 * left`.
- If the shape is ready, missing zero cells and `options` contains a T, try `prove`. Accept only when the finish leaves at most two holes.

### 3. Trace or expand

On success return a copy of the **first offer** with `reason` equal to `'triple'` or `'double'`, the actual setup `depth` and `path`. Path starts after that first offer. Include `{rows, hold, index}` for each setup, excluding the final T.

Otherwise, if time remains, rank survivors by descending quality. Keep the first `width` unique positions by rows, index and hold. For each, use `children` with the ceiling to make the next round. Keep the first move and a link to the parent. Break ties in generation order.

Try **Five before the T** in Play. Select **Triple · full path** and follow it through the kick.

## Hints

### The evidence is upside down

`rows[height-1-y]` gives the mask for grid row y. Test bit x with `& (1<<x)`. A missing mask behaves like zero in bitwise operations.

### The search misses the turn with the T

The depth counts pieces you've already used for setup. Try a proof before ranking the next set. Keep unfinished shapes when the T is still on the way.

### Following a successful path home

Make a fresh Set per depth. Attach `parent` to children and follow it backwards with a loop when you succeed. Add each state at the front of the path.
