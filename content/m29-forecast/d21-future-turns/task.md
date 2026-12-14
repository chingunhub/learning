---
title: "Drill: advance a compact forecast"
kind: forge
workspace: rivals
env: node
summary: "Track hold and the queue with one index. Grow a search tree without drawing a fresh bag or touching the actual game."
focus: ["src/future.js"]
parts:
  - { title: "Pack a real offer", file: src/future.js, symbol: rootState }
  - { title: "Branch on hold", file: src/future.js, symbol: options }
  - { title: "Expand the board", file: src/future.js, symbol: children }
readonly: ["preview.js"]
preview: preview.js
needs: ["m29/l21-future-turns"]
---

Finish `src/future.js`. The packed forecasts from the last exercise are precomputed once for you.

### 1. Pack a real offer

`rootState(view, move)` returns `{ rows, index, hold }` for a real offer. Pack `move.grid`. Look at the first command. A hold puts the current type in the pocket. Only an empty-pocket swap advances the preview index to 1.

### 2. Branch on hold

`options(state, next)` returns branch descriptors `{ type, index, hold }`. Read the current type from `next[state.index]`. Return `[]` when it is unknown. Keep first. If swapping would give a different known type, add the swap second. Advance past the current letter, plus one for an empty-pocket swap.

### 3. Expand the board

`children(state, next, ceiling = 20)` uses each branch and every precomputed pose in order. Project the drop. Skip rejected poses. Return an array of `{ rows, cleared, index, hold }`.

No mutations. The caller decides whether a cleared row should reduce the ceiling on the following turn. Play will do that in this exercise.

## Hints

### Where did the active piece come from?

Before the first placement the active type is outside `view.next`. Later it comes from `next[index]`. Keep these two conventions separate.

### Swapping with an empty hold

Use `hold ?? next[index+1]` for the piece you would place after swapping. A swap saves the current type.

### One branch changes its siblings

The argument to `drop` is always the parent’s rows. Each sibling begins from that same state.
