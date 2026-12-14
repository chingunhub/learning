---
title: "Drill: freeze rows without clearing them twice"
kind: forge
workspace: modes
env: node
summary: "Reassemble cleared cells into coloured rows. Raise the floor, protect the next spawn and restore a moving piece without teleporting it."
focus: ["src/bank.js"]
parts:
  - { title: "Freeze cleared rows", file: src/bank.js, symbol: freeze }
  - { title: "Thaw the well", file: src/bank.js, symbol: thaw }
readonly: ["preview.js"]
preview: preview.js
needs: ["m26/l10-ice-shelf"]
---

Complete `freeze` and `thaw` in `src/bank.js`. These run at the boundary between the old engine and your new rules.

### 1. Freeze cleared rows

`freeze(zone, game, note)` returns the same zone unchanged if it isn't active, there is no lock or the move cleared no rows. Otherwise:

1. Rebuild ten-cell rows from `note.cells`. A cell contains `row`, `col` and `color`. Don't assume the list is sorted. Prepend the new rows in top-to-bottom order to `zone.bank`.
2. Keep the **bottom** `Math.min(20, 26 - bank.length)` rows of `game.grid`. Zero means a truly empty grid. Call the supplied `checkSpawn(game)` after resizing.
3. Add `power(note).total` to stored `power`. The engine already paid the ordinary score. Award an additional 100 points per cleared line, plus one more copy of `note.points` for a four-quarter start, plus one more copy if the new bank is at least eight lines deep. These stack.
4. Add the **additional** points to `game.score` and `zone.bonus`. Return a new zone with these changes. Only the game is mutated.

### 2. Thaw the well

`thaw(game, fresh = false)` restores 20 live rows by prepending independent empty rows. Move the falling piece down by the number restored. If `fresh`, put it at row zero **instead** and call `checkSpawn(game)`.

## Try it in Play

Select **Lift the floor** and drop the I. Some rows remain in play. Press **V** to thaw. Try **Reach 26** once. There's no need to play a full match to exercise the zero-height case.

## Hints

### Rebuilding frozen rows from cells

Use one array of ten colours per row number. A Map key is a row number and its value is the new array.

### The bank leaves no playable rows

`grid.slice(-height)` is a trap. Negative zero is zero, so you'd copy the entire grid when you want no rows. Try `grid.slice(grid.length - height)`.

### A release awards the same score twice

The multiplier applies to `note.points` only. Track the extra amount so a later release never pays those points a second time.
