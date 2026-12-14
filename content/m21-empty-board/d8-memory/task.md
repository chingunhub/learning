---
title: "Drill: remember failed searches"
kind: forge
workspace: rivals
env: node
summary: "Pack a row into bits, build a safe key and measure the work saved by remembering dead ends."
focus: ["src/memo.js"]
parts:
  - { title: "Pack a row", file: src/memo.js, symbol: rowMask }
  - { title: "Identify the question", file: src/memo.js, symbol: stateKey }
  - { title: "Use the cache", file: src/memo.js, symbol: shortFinish }
readonly: ["preview.js"]
preview: preview.js
needs: ["m21/l8-memory"]
---

In `src/memo.js`, connect a key to the memory in your last drill.

### 1. Pack a row

`rowMask(row)` returns a number. If a cell is not null, set the bit for its column using `1 << col` and bitwise OR. Column 0 is worth 1 and column 9 is worth 512.

### 2. Identify the question

`stateKey(state, remaining)` must return a string. States with the same occupied cells and the same remaining information should compare equal, regardless of paint colour or object identity. Include these facts.

- Remaining turns
- Current piece type, row, column and rotation
- Hold letter or an empty marker, and whether hold is available
- Ordered queue and every row mask in order

Use separators to avoid ambiguous numbers. Ignore score. Assume ordinary game pieces whose type and rotation determine their shape.

### 3. Use the cache

`shortFinish(view, turns, budget, remember = true)` returns the result of `finish`. Pass a function that calls `offers(state, straightDrops)` as argument four. Argument five is `stateKey` when remembering failures, otherwise `null`.

## Try it in Play

Choose **Dead end**. Compare the expansion counts with both memory settings. Lower the budget to 15. Why can one search return **none** when the other still says **limit**?

## Hints

### What belongs in each bit?

Start at zero and use `bits |= 1 << col` for each occupied cell. Do not shift the cell colour.

### Two positions get the same key

Join the visible letters first. Put the other fields and the row masks into an array and join them with a different separator.

### The search keeps returning to the start

Pass a function to finish so the next view travels into each expansion. Capturing the starting view by mistake makes the tree repeat its root.
