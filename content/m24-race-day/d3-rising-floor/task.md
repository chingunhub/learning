---
title: "Drill: raise the floor without losing a block"
kind: forge
workspace: modes
env: node
summary: "Generate training garbage with a different gap each row. Raise the board and remember anything pushed past the ceiling."
focus: ["src/garbage.js"]
parts:
  - { title: "Choose the gaps", file: src/garbage.js, symbol: gaps }
  - { title: "Lift the grid", file: src/garbage.js, symbol: raise }
readonly: ["preview.js"]
preview: preview.js
needs: ["m24/l3-rising-floor"]
---

Implement `gaps` and `raise` in `src/garbage.js`. Use the imported `GARBAGE` colour. The training well has ten columns numbered 0 through 9.

### 1. Choose the gaps

`gaps(count, random, last = null)` returns an array of column numbers. Call `random()` exactly once per row. Its value is at least 0 and less than 1.

When `last` is null, choose uniformly from ten columns. Otherwise choose from the nine columns other than `last`, in ascending order. Remember this result for the next roll. Two separate calls can continue a sequence by passing its last column.

### 2. Lift the grid

`raise(grid, columns)` returns `{ grid, overflow }` without changing or sharing rows with the input. Keep the same height.

For each gap in order, remove the first row and append one row of garbage with a single null there. If **any** removed row contained a block, return `overflow: true`. The last gap in the list ends up on the bottom.

## Try it in Play

Add three rows. Reset and add three again at the same seed. Compare gaps and upcoming pieces. Then keep adding rows without moving. Is the loss a blocked spawn or a row actually being pushed out?

## Hints

### The gap repeats at column zero

Choose with `Math.floor(random() * choices)`. Column 0 is a real previous gap, so test for null explicitly.

### Raising a copy changes the original

Start with `grid.map(row => row.slice())`. A shallow copy of the outer array alone shares the old rows.

### Overflow disappears on the next row

Read the return value of `shift()`. Once `overflow` becomes true, leave it true.
