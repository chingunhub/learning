---
title: "Drill: read a half-built spin"
kind: forge
workspace: rivals
env: node
summary: "Scan a stack for the air a T still needs. Give a nearly complete pocket a better score than a vague resemblance."
focus: ["src/pocket.js"]
parts:
  - { title: "Scan for a pocket", file: src/pocket.js, symbol: pocket, cue: "Count missing" }
  - { title: "Test the entry", file: src/pocket.js, symbol: pocket, cue: "Check the entry" }
readonly: ["preview.js"]
preview: preview.js
needs: ["m30/l24-pocket"]
---

Implement `pocket(rows, size)` on the bottom-first row masks from `pack`. Size is 2 or 3. Return `null` if nothing qualifies.

### 1. Scan for a pocket

- Bases from `max(0, rows.length - 6)` up to the last occupied height, inclusive. Read five rows from each base, using zero above the stack.
- Centre columns 1 to 8, left wing (`side = -1`) then right (`1`).
- Work out `missing` from the bottom `size` rows. Leave exactly four cells for the T. Skip a negative result.

### 2. Test the entry

The centre column must be free in low, middle and high. For a double, the middle three must be free, and `ready` means the high wing is filled.

For a triple, the middle and roof wings must be empty. At ledge height the centre, wing and the next cell out in that direction must all be empty and inside the board. A roof block above the centre sets `ready`.

**Reject buried holes**

Within the five rows, discard a shape when an empty cell has any occupied cell higher in the same column, with these exceptions:

- Low row allows the shaft.
- Middle allows the T's occupied cells in that row.
- High, **triples only**, allows the shaft. For doubles don't inspect the high row for holes.
- Don't test the ledge or roof for holes.

**Score the pocket**

Give three points for a filled low wing if it's a double, or if both low and high wings are filled for a triple. Add four if ready, subtract `missing`.

Return `{ base, x, side, quality, missing, ready }` for the highest quality. Keep the first tie. In Play, compare **Triple** and **Right side**. Click a roof cell to remove it and inspect the change.

## Hints

### Which bits describe a wing?

With a left wing, try `1 << (x - 1)`. For all three middle columns together use `7 << (x - 1)`.

### The entrance is blocked above the slot

For each row under inspection, OR all the rows above it, AND with the inverse of this row, then mask away the allowed cells. A nonzero result means a blocked hole.

### Equal pockets change the winner

Use `Boolean(roof & shaft)` to return a real boolean. Compare with the previous best using a strict greater-than so equal candidates keep their order.
