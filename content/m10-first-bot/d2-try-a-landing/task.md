---
title: "Drill: make a scratch board"
kind: forge
workspace: blockfall-cpu
env: node
summary: "Lock and clear a hypothetical piece while preserving the live well."
focus: ["src/simulate.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m10/l2-try-a-landing","m10/l1-read-the-stack"]
---

Implement `simulateDrop(grid, piece)` in `src/simulate.js`.

1. Ask `collides(grid, piece)` whether the starting pose is blocked. Return `null` if it is.
2. Compute a fresh piece at its landing row. `dropDistance(grid, piece)` returns a distance from the current pose.
3. Give each row of a new well its own array. Lock the landed piece into that copy, then clear completed rows.
4. Return `{ grid: after, piece: landed, cleared }`. Here `cleared` is the number returned by `clearRows(after)`.

Leave the supplied piece and every original row intact. Even an outcome with zero clears has its own grid.

Pick **Double**, then move the square one column to the side. The center clears two rows. On the side it rests on the stack. Move it back and the double should still be available.

## Try it in play

Choose **Double**. **At contact** shows where the O landed before any row disappeared. Compare that with **Remove rows**. A warning appears if either the input grid or the starting piece changes during simulation. Try simulating two different columns in a row to expose a shared-row bug.

## Hints

### The square stops at the wrong row

The distance is relative. Add it to `piece.row` even when the fixture starts halfway down the well.

### The left well changes when I move the square

Copying an outer array shares the rows. Make a new array from every row before locking.

### My count is zero on the double

Which board does `clearRows` see? Both locking and clearing should operate on the same scratch board.

### A wall makes the simulation behave strangely

Starting inside a wall is a separate case. Ask about collision before asking for the drop distance.
