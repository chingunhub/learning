---
title: "Drill: project a drop with row masks"
kind: forge
workspace: rivals
env: node
summary: "Precompute every translated rotation of a piece and drop it on a stack using numbers instead of coloured grids."
focus: ["src/patterns.js"]
parts:
  - { title: "Pack the board", file: src/patterns.js, symbol: pack }
  - { title: "List the footprints", file: src/patterns.js, symbol: patterns }
  - { title: "Drop one footprint", file: src/patterns.js, symbol: drop }
readonly: ["preview.js","projection.js","projection.css"]
preview: preview.js
needs: ["m29/l20-footprints"]
---

Use `rowMask` from the memo drill to finish `src/patterns.js`. The grid and piece matrices are top first. Every mask array is bottom first.

### 1. Pack the board

`pack(grid)` returns a new array of masks. Remove empty rows only from the very top. An empty board becomes `[]`.

### 2. List the footprints

`patterns(type)` returns all distinct placements of its silhouette across ten columns. Use the original rotation, then three right turns. Within each turn, slide the silhouette from left to right. Keep the first occurrence of each array. Remove padding from the shape. Ignore the starting column of the active piece.

### 3. Drop one footprint

`drop(rows, pose, ceiling = 20)` starts above the stack and sinks the footprint until the next step overlaps or crosses the floor. If the **resting** silhouette would exceed the ceiling, return `null` before clearing anything. Otherwise add it to a copy, remove every `FULL` row and return `{ rows, cleared }`.

In Play, slide an O to the right edge of **Twin gap**, apply the drop and try another O. Compare its two decimal masks with the original board.

## Hints

### My footprint includes blank cells

`SHAPES` uses 0 for blanks. The grid uses null. Convert zeros before calling `rowMask`. Remove empty borders before generating shifts.

### Equivalent rotations crowd the list

Use one OR across the silhouette to find both edges. Shift every row together. A Map keyed by `rows.join(",")` can keep the first unique footprint for each column.

### The shape falls one row too far

Start with `bottom = rows.length`. Check each mask against `rows[bottom - 1 + y] ?? 0` before lowering. Use the length **after merging** to count the removed rows.
