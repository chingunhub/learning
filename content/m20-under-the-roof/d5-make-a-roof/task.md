---
title: "Drill: prove a setup before paying for it"
kind: forge
workspace: rivals
env: node
summary: "Give Master a small search budget. Find a reachable T double or triple on the very next turn."
focus: ["src/setups.js"]
parts:
  - { title: "Count promising rows", file: src/setups.js, symbol: windows }
  - { title: "Choose a setup", file: src/setups.js, symbol: setUp }
readonly: ["preview.js"]
preview: preview.js
needs: ["m20/l5-make-a-roof"]
---

In `src/setups.js` implement `windows(grid)` and `setUp(view, roots, budget = 4, search)`. The caller has already paid for `roots`, the offers on this board. The budget counts **extra** searches.

### 1. Count promising rows

`windows(grid)` counts rows with **one, two or three** empty cells. Check the floor and the top separately. Do both count if each has exactly two gaps?

### 2. Choose a setup

In `setUp`, rate the roots with `masterValue` using `view.chain ?? 0`. Return the best immediately for an empty list, zero budget, a perfect clear or a difficult clear of at least two rows.

Otherwise, pick a short list. A possible setup has all these properties.

1. It clears nothing. A T comes into play next.
2. It adds one to four holes compared with `measure(view.grid).holes`.
3. Its tallest column is at most 12. It leaves at least two promising rows.

Sort a **new** list. Aim for four new holes if the original board has at least three promising rows, or one new hole otherwise. Sort by absolute distance from that target, then shorter input list. Preserve ties.

**Try the reply**

Take at most `budget` candidates. For each one call `offers({ ...move.after, canHold: false }, search)`. Keep only full spins clearing at least two rows. Let `bestOf` pick the strongest reply by `masterValue` at the same chain.

Compare `reply.value - 2` with the best so far. The two points are a small price for waiting. If strictly better, keep a copy of the **first move** with this new `value` and the graded `reply`. Return the winning move or `null`.

## Try it in Play

Choose **Build a triple**. Set the budget to zero, then four. Replay both placements. Which of the Z's four squares made it possible? Toggle **Edit starting cells** and remove a block from the central channel's wall. Does the forecast change?

## Hints

### Every empty row looks inviting

Use `row.filter(cell => cell === null).length`. A completely empty row and a completely full row are both unhelpful.

### Ties change the order

Apply `filter` before `sort` to protect the caller's order. `a - b || shorterA - shorterB` only uses the second comparison for a tie.

### The second turn has no legal reply

`bestOf([])` with a rate function returns null. Check for a reply before you subtract anything. The first move and the reply have different input lists.
