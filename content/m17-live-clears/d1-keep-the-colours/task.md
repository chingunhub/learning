---
title: "Drill: save the disappearing cells"
kind: forge
workspace: studio
engine: blockfall
env: node
summary: "Save the original row, column and colour of every cell that will disappear."
focus: ["src/capture.js"]
readonly: ["preview.js","studio.js","view.js","studio.css","fixtures.js"]
preview: preview.js
needs: ["m17/l1-keep-the-colours","m09/l24-what-happened","m08/l19-a-beat"]
---

Open `src/capture.js`. The stage has a four-line clear lined up. **Drop** locks the long piece. For this drill the stage waits at the exact moment before the rows disappear.

## Your task

Write `takeCells(game)`. Return a fresh array of plain objects, one for **every cell in each row** of `game.clearing.rows`. Each object looks like `{ row, col, color }`.

- Read the colour in `game.grid[row][col]`. It's a string.
- Follow the order of the supplied row numbers. Within a row, go from column 0 to the last column. The tests also use small wells.
- When `game.clearing` is `null`, return an empty array.
- Leave the grid and the list alone. A later write into the grid must leave your result intact.

For `{ grid: [['red', 'blue']], clearing: { rows: [0] } }` the answer is:

```js
[
  { row: 0, col: 0, color: 'red' },
  { row: 0, col: 1, color: 'blue' },
]
```

Try **Perfect**. There should be twenty saved cells. Switch to **Free play** and land a piece on the empty floor. The strip should stay empty.

## Hints

### No rows are clearing

The only early exit is the case with no `clearing` object. Check that before reading `.rows`.

### Which cell do I sample?

In the outer loop, `for (const row of game.clearing.rows)` gives you the actual row number. Inside, count `col` from zero to `game.grid[row].length - 1`.

### Every particle has the same colour

Start with one empty result. Each trip through the inner loop pushes a **new object** containing the two numbers and the colour at that address. Return after both loops.
