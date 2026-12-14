---
title: "Drill: teach Counter to dig"
kind: forge
workspace: rivals
env: node
summary: "Track the exposed garbage gap, compare progress before and after a turn and account for incoming pressure."
focus: ["src/counter.js"]
parts:
  - { title: "Follow a gap", file: src/counter.js, symbol: inspect }
  - { title: "Choose a route", file: src/counter.js, symbol: counter }
readonly: ["preview.js"]
preview: preview.js
needs: ["m22/l14-counter"]
---

In `src/counter.js` implement `inspect(grid)` and `counter(view, roots)`. In this course neutral cells use the exact exported value `GARBAGE`. A coloured block is never counted as garbage.

### 1. Follow a gap

Return `{ depth, target, cover }`. Count every row containing at least one garbage cell in `depth`. The target is the column of the first null in the **highest** garbage row with a gap. Count non-null cells strictly above that gap in the same column. Use `target: null` and `cover: 0` if there is no open garbage gap. Never change the board.

### 2. Choose a route

Use `bestOf`. Start with `masterValue(move, view.chain ?? 0)`. Let `removed` be the drop in garbage depth. Let `incoming` be `view.incoming ?? 0`.

- Add 24 per garbage row removed.
- Subtract six per unit of **remaining** cover.
- Add nine per row cleared, counting no more than `incoming`.
- Take the tallest resulting column, add `incoming` and subtract 14. Clamp that answer to at least zero. Subtract twice its square from the grade.

Return `null` for an empty list. Otherwise return the selected offer with its `value`, `removed` and `reason`. Use `'dig'` if you removed a garbage row, `'uncover'` if you removed none but the **starting** target was covered, or `'guard'` otherwise.

## Try it in Play

Choose **Open shaft**. Which letter should come out of hold? Advance past the lock. Where is the new gap? Compare with **Buried gap** and change incoming pressure.

## Hints

### The hole is in column zero

Look for `row.includes(GARBAGE)`, then find a gap with `row.indexOf(null)`. Column zero is a real target. Use an explicit null comparison.

### Every reply has the same depth

Compute starting depth once. Measure each resulting grid inside the scoring callback.

### The right move has the wrong reason

After choosing a winner, compute its removed count once more. Use the original cover only when choosing the reason.
