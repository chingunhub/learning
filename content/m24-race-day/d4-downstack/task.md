---
title: "Drill: build Dig and Survival"
kind: forge
workspace: modes
env: node
summary: "Count actual garbage rows removed, replace a finite supply and schedule rising pressure in milliseconds."
focus: ["src/climb.js"]
parts:
  - { title: "Set the initial counts", file: src/climb.js, symbol: start }
  - { title: "Advance after a lock", file: src/climb.js, symbol: climb }
readonly: ["preview.js"]
preview: preview.js
needs: ["m24/l4-downstack"]
---

Complete `start(mode)` and `climb(mode, state, note, ms)` in `src/climb.js`. The preview handles the actual grid using your previous drill.

### 1. Set the initial counts

`start` returns `{ rise, dug, sent, due, waiting, done }`. Begin with 0 for all counts, `due: 4000` and `done: false`. For `'dig'` only, both `rise` and `sent` start at **6**.

### 2. Advance after a lock

In `climb`, on every lock return a new object of that shape. `rise` is just the number to add **this time**. `sent` is all rows supplied, including the initial rows. Count the distinct row numbers of cells whose `color` is `GARBAGE` in `note.cells` and add that count to `dug`.

**Dig**

Replace one for each garbage row removed, stopping at **20 sent overall**. Set `done` when at least 20 have been dug. Leave the timer and waiting count alone.

**Survival**

Collect every deadline up to and including `ms`. Each one adds one to `waiting`. Advance `due` by the interval calculated at that deadline:

```js
Math.max(1000, 4000 - 250 * Math.floor(due / 10000))
```

When `note.rows` is positive, keep all of them waiting and set `rise` to zero. Otherwise raise at most four waiting rows. Subtract only those raised and include them in `sent`. Survival runs until top-out.

## Try it in Play

Finish **Dig** with the rehearsal. Switch to **Survival**, select **Late wave**, then drop. Three overdue rows should appear at once. How long until the fourth?

## Hints

### Several grey cells share one row

Count rows with `new Set(cells.map(cell => cell.row)).size` after filtering for grey.

### The dig keeps adding rows

`Math.min(removed, 20 - state.sent)` can be zero even on a successful dig.

### A long frame skips an attack

Use `while (due <= ms)`. A deadline belongs to the schedule. Keep advancing it from its previous value.
