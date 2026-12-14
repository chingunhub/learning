---
title: "Drill: rule out impossible lengths"
kind: forge
workspace: rivals
env: node
summary: "Use a conservation rule to skip searches that cannot end in an empty grid."
focus: ["src/area.js"]
readonly: ["preview.js","clearLab.js"]
preview: preview.js
needs: ["m21/l6-count-before-search"]
---

Implement `lengths(grid, turns)` in `src/area.js`. Return a list of possible **positive** placement counts from 1 through `turns`, in increasing order.

- Each non-null cell contributes one. Count how many rows already contain at least one such cell.
- For each candidate count, add four cells per placement. Divide the new total by `grid[0].length`, the width.
- Keep it only if the resulting row count is a whole number and at least the number of occupied rows.

Look at the current board only. Don't inspect the queue, simulate drops or edit the rows. An already empty board is allowed. We're asking when it might become empty **again**.

## Try it in Play

Choose **Scattered** and set **Turns** to one. Why does the tempting answer fail? Add or remove a cell, then slide to ten turns. Try the same with **Two turns**.

## Hints

### Counting occupied rows and cells

Use a local counter per row. Add it to the total and count the row once if the counter was positive.

### Can those cells fill whole rows?

Try `Number.isInteger(total / width)`. Alternatively, `total % width === 0` checks for a zero remainder.

### Several finishes look possible

Try every candidate count, even after finding a valid one. A single board can have more than one answer.
