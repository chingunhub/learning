---
title: "Drill: measure a shortcut before trusting it"
kind: forge
workspace: rivals
env: node
summary: "Move the start of a search closer to the stack, replay the skipped inputs and track a per-decision budget."
focus: ["src/budget.js"]
parts:
  - { title: "Skip empty space", file: src/budget.js, symbol: skySearch }
  - { title: "Meter one decision", file: src/budget.js, symbol: makeBudget }
readonly: ["preview.js"]
preview: preview.js
needs: ["m23/l17-skyline"]
---

In `src/budget.js` implement `skySearch` and `makeBudget`. The checks compare **sets of results** and replay actual inputs.

### 1. Skip empty space

Find the index of the first nonempty row. Use the board height if the grid is empty. Subtract five. Call the result `stop`.

Use ordinary `arrivals(grid, piece)` if `stop <= 0`, the piece isn't in row zero, or it has turned. Otherwise search from a copy with `row: stop`.

Also index `straightDrops(grid, piece)` at the original spawn by `landingKey`. For a plain lock with a match, return the short choice with `spin: 'none'`. For every other result return the searched offer with `stop` down inputs before its commands. Don't change the grid or the original piece.

### 2. Meter one decision

`makeBudget(limit, thorough = skySearch)` returns `{ search, report }`. Both are functions. The first `limit` calls to `search(grid, piece)` should use `thorough` and increment `used`. All later calls should use `straightDrops` and increment `cheap`. Return those results unchanged.

`report()` returns a fresh `{ used, cheap }` snapshot. Neither a different meter nor a changed snapshot may alter these counters.

## Try it in Play

Press **Measure**. Compare with a board you've made taller using **Edit starting cells**. Pick **Triple**. With the T in hold, how many full searches have to be available to find its spin?

## Hints

### An empty skyline

`findIndex` returns −1 when none of the rows match. Handle that before subtracting the margin.

### The replay starts in midair

The prefix is `Array(stop).fill('down')`. Use a new input array for each returned route.

### Two budgets share a counter

Declare both counters inside `makeBudget`, outside the returned functions. Each call to the factory gets a separate pair.
