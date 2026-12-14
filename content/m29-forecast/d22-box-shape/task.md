---
title: "Drill: keep a few promising futures"
kind: forge
workspace: rivals
env: node
summary: "Score a small box for a perfect clear and keep a short list of distinct futures over three turns."
focus: ["src/packing.js"]
parts:
  - { title: "Count set bits", file: src/packing.js, symbol: weight }
  - { title: "Score a shape", file: src/packing.js, symbol: shape }
  - { title: "Prepare the offers", file: src/packing.js, symbol: candidates }
  - { title: "Forecast three turns", file: src/packing.js, symbol: project }
readonly: ["preview.js","labPlay.js"]
preview: preview.js
needs: ["m29/l22-box-shape"]
---

Finish `src/packing.js`. The remaining height is the number of lines still needed to empty the box. A clear reduces it by its row count.

### 1. Count set bits

`weight(n)` counts set bits in a non-negative ten-bit number.

### 2. Score a shape

`shape(rows, height, hold)` counts holes, occupied columns and solid columns across exactly `height` rows. Count solid columns from each edge, stopping at the first gap independently on each side. Count a change at each of the nine internal boundaries where one column has a cell somewhere and the other has none.

A finished box (`height === 0`) gets 200 immediately. Otherwise use these weights. Add 6 per edge column, 2 per solid column, 3 for an I in hold. Subtract 2 per occupied column, 22 per hole and 1 per change. Edge columns also earn the solid reward.

### 3. Prepare the offers

`candidates(view, roots, height)` makes `{ move, state, left, value }` for each real offer using `rootState`. Reject any result taller than `height - move.cleared`. Store that new limit as `left` and evaluate the resulting shape. Return highest value first, stable on ties.

### 4. Forecast three turns

`project(candidates, next, width = 10)` receives this sorted list. Expand up to `width` distinct parents at each of three additional depths. Call `children(state, next, left)`. Keep the original `move` with each child, subtract newly cleared rows, evaluate and sort the new list. If a depth has no children, stop.

Return the winning move from the deepest nonempty list. With no candidates, return `undefined`. No input mutations.

## Hints

### Wall edges inflate the score

The number of internal changes can be counted with a loop from column 1 to 9, comparing adjacent occupied bits. Ignore both outside walls.

### A row is missing from the box

Start `solid` at `FULL` and `used` at 0. Use 0 for a missing row in the box.

### Near-identical candidates crowd out the rest

A Set of `[left, state.index, state.hold, ...state.rows].join("/")` can keep duplicates from taking another place. Create a fresh Set for each depth.
