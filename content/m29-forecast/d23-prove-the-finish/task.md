---
title: "Drill: prove a seven-piece finish"
kind: forge
workspace: rivals
env: node
summary: "Search a shrinking box for an empty board, then replay the supporting states against the real movement rules."
focus: ["src/box.js"]
parts:
  - { title: "Choose the boxes", file: src/box.js, symbol: box, cue: "Try the eligible" }
  - { title: "Search each box", file: src/box.js, symbol: box, cue: "function solve(" }
readonly: ["preview.js"]
preview: preview.js
needs: ["m29/l23-prove-the-finish"]
---

Implement `box(view, roots, budget = 1400)` using the earlier area check, the packing weights and the compact children. Keep the engine's real first move intact.

### 1. Choose the boxes

Return `null` for a stack taller than four or no roots. Use `lengths(view.grid, 10)` to enumerate turn counts in order. Convert each to a target height `(cells + 4 * turns) / 10`. It must fit the grid, fit within four rows and cover the packed stack.

Use `candidates` for each height. Remember the **last nonempty** sorted list as a fallback. Try a proof only for plans of at most seven turns that fit `1 + view.next.length`.

### 2. Search each box

For every candidate, visit its state and remaining height. Height zero succeeds even at the budget limit. Reject repeat states and stop expanding when the budget runs out. Share the Set and expansion count across all candidates. A key must include height, preview index, hold and rows.

Give `children` the current ceiling. Visit them in descending `shape` order using the **new** remaining height and the child's hold. Keep ties stable. Save only the successful path.

**Report the result**

- For a proof, return the real move's fields plus `{ reason: 'solve', work, path }`. Work counts newly expanded nonempty states. Path is an array of states, beginning just after the first move and ending with no rows.
- Otherwise use `project(list, view.next)` on the fallback, adding `{ reason: 'pack', work }`. Do not include a proof path.
- Return `null` if there was no candidate.

Try the same board at different budgets. The first move always belongs to the original set of offers.

## Hints

### How many cells still fit?

Add `weight(row)` for every packed row to count cells. The stack height is simply the length of the packed array.

### Which search steps cost budget?

Give the recursive function a boolean return value. Check for a zero ceiling first. Only increment the counter when you actually expand a new state.

### The proof comes back in reverse

When a recursive call succeeds, `path.unshift(child)` before returning true. At the root use `[candidate.state, ...path]`.
