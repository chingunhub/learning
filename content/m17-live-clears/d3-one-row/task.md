---
title: "Drill: try one higher spawn"
kind: forge
workspace: studio
env: node
summary: "Distinguish an ordinary spawn, a one-row rescue and a real block-out. Recognise a clutch clear."
focus: ["src/headroom.js"]
parts:
  - { title: "Spot danger", file: src/headroom.js, symbol: inDanger }
  - { title: "Rescue a spawn", file: src/headroom.js, symbol: rescue }
readonly: ["preview.js"]
preview: preview.js
needs: ["m17/l3-one-row"]
---

Write the two functions in `src/headroom.js`. This studio has a one-row grace rule for blocked spawns.

### 1. Spot danger · `inDanger(grid)`

Return a boolean. Is any cell in the **first three rows** filled? Empty cells are `null`. A small example may have fewer than three rows.

### 2. Rescue a spawn · `rescue(game)`

The stage calls this just after the engine tries to spawn. If `game.over` is false, return `false` immediately.

Test a **copy** of `game.piece` exactly one row higher. Check `collides(game.grid, copy)` and `pieceCells(copy)`. At least one cell must have `row >= 0`.

- Success means assigning the copy to `game.piece`, clearing `game.over` and returning `true`.
- Failure means changing nothing and returning `false`. Never keep climbing or slide the piece for the player.

**High spawn** tries the same blocked T each time. If your rescue succeeds, press Left twice. **Clutch** uses your first function to remember danger before the clear.

## Hints

### How much of the ceiling do I check?

`grid.slice(0, 3)` works even on a grid with only two rows. Ask whether some row contains some non-null value.

### My trial changes the real piece

Make a candidate with object spread. Set its row after the spread so the old row cannot overwrite it.

### The piece starts completely out of view

Refuse on a collision or when `pieceCells(candidate).every(cell => cell.row < 0)`. Only the last few lines should change the game.
