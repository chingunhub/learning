---
title: "Drill: plan two pieces"
kind: forge
workspace: blockfall-cpu
env: node
summary: "Compare a shortlist of moves by playing out the next visible piece."
focus: ["src/plan.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m11/l6-look-ahead","m10/l3-choose-a-move","m11/l4-reachable-drops","m11/l5-use-the-pocket"]
---

Implement `planTurn(view, width = 3, weights = WEIGHTS)`. The supplied width is a nonnegative integer.

1. For each `turnOptions(view)` branch, enumerate `reachableDrops` and call `rankMoves` with the given weights. Attach its input prefix to each path and attach `nextType`, the branch's first remaining letter or `null`.
2. Rank those roots together by descending immediate `value`. Keep stable input order on ties. Return `null` if there are no roots. At width zero return the greedy root with `forecast: 0` and `total: value`.
3. For each of the best `width` roots, spawn `nextType` on that root's resulting board. Rank the `straightDrops` for that piece with the same weights. Use the best reply's value as `forecast`. An unknown letter gives zero. A known letter with no reply gives `-Infinity`.
4. Pick the highest `total = value + 0.5 * forecast`. On a tie keep the first finalist. Return the root's ranked fields, its `nextType`, `forecast`, and `total`. The returned `moves` play **one** piece on the real board.

Start with **L + I puzzle**. Compare widths one and three. **Show replies** draws the best straight I landing on each resulting board. Use **Play forecast** to execute only the chosen root move. **Next seed** takes the same planner into an empty well with a fresh bag.

## Try it in play

On the **L + I puzzle**, switch between **Show replies** and **Show roots** before committing either side. **Time search** measures the median of five calls at each width after one warm-up with the same starting board. A new move means the returned keys differed from greedy. It says nothing about whether the move was better.

Try **Play greedy**, reset to the same puzzle, then **Play forecast**. Compare the placement for the I. Report which extra work changed your first decision and which just cost time.

## Hints

### The CPU tries to play two pieces

The reply contributes only a number. Return the first move's grid and its own prefixed route.

### Hold gives the wrong forecast

Save each branch's remaining next letter when expanding its roots. It can differ from `view.next[0]`.

### Changing width never changes anything

Shortlist after merging all hold and keep roots. Compare their combined totals, even if the best immediate root was considered first.

### A doomed board returns null

The first real finalist is a fallback even if its total is negative infinity. A null best choice should accept that first candidate.
