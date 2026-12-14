---
title: "Drill: measure the well"
kind: forge
workspace: blockfall-cpu
engine: blockfall
env: node
summary: "Measure the height, holes, and roughness of a stack."
focus: ["src/features.js"]
readonly: ["preview.js","lab.js","src/scenarios.js"]
preview: preview.js
needs: ["m10/l1-read-the-stack"]
---

Open `src/features.js` and implement `measure(grid)`. A grid is a rectangular array of rows. Each cell contains a color or `null`. The game uses 20 rows and 10 columns. The small worked examples use the same rules.

| Returned field | What to calculate |
| --- | --- |
| `heights` | One height per column in left-to-right order. Empty columns get zero. |
| `height` | Sum of all column heights. |
| `holes` | Count of empty cells below the first occupied cell of their own column. |
| `bumpiness` | Sum of the absolute differences between neighboring heights. |

Keep the input grid intact. For the three-column diagram in the lesson the result is `{ heights: [2, 3, 0], height: 5, holes: 1, bumpiness: 4 }`.

Select **Steps** in the preview. A correctly measured roof appears in green in the right well. Click a cell in the left well, or focus the board, select a cell with the arrows and toggle it with Enter. Add a block over an empty column and check which cells turn orange.

## Try it in play

Begin with **Double**. Clear a bottom cell in the first column. Write down the change in height, holes and bumpiness before you inspect the readout. The numbers in brackets are deltas from the previous measurement. Try to change just one measurement.

**Try a second board.** In **Trace**, count the holes by hand. Save the original under **Edit example → My examples**, move the top block into the empty cell directly below it, and adjust the expected count. Save this board too. Can you pass both checks with the same code?

## Hints

### The roof is off by one

A cell on the floor should have height one. Which subtraction gives one when its row is `grid.length - 1`?

### Empty sky is counting as holes

Walk down each column with a fresh variable that remembers whether you have found its first block.

### A flat board has rough edges

Add a difference only when the column has a neighbor on its left. Start the difference at column 1.

### A larger well breaks the code

Take the height and width from the supplied grid. The preview and worked examples have different dimensions.
