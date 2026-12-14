---
title: 'Drill: draw the well'
kind: forge
workspace: blockfall
env: node
summary: Build the grid and paint it on the canvas.
focus: ['src/grid.js', 'src/render.js']
parts:
  - { title: "Build an empty grid", file: src/grid.js, symbol: createGrid }
  - { title: "Paint a single cell", file: src/render.js, symbol: drawCell }
  - { title: "Draw the well", file: src/render.js, symbol: drawGrid }
readonly: ['src/config.js', 'preview.js']
preview: preview.js
needs: [m01/l1-the-grid]
---

You'll build the empty well in three steps. The **live preview** runs your code each time you stop typing.

Try the **Guide** first. Find row 7, column 3 and predict where its top-left corner lands in pixels. Move one square down. Which number changed? **Your cell** runs just your `drawCell` over a guide, so you can check it before you've written `drawGrid`. **Your well** shows your drawing alone.

Choose **Trace** under the editor to walk through your own loop. Click a line number to jump to its next turn. Watch whether the rows get different array numbers. Once you've written `drawCell`, jump between drawing calls with the arrows beside the canvas. Click a square to return to your `fillRect` line and inspect `col` and `row`. You can change the sample input without submitting an attempt.

When it works, you'll see this. The preview drops a few coloured cells in so there's something to look at, and you can **click any cell** to fill or empty it.

```viz-grid
{
  title: 'What the preview shows when all three functions work (bottom of the well)',
  size: 24,
  rows: [
    '..........',
    '..........',
    '..........',
    '......T...',
    'J....TTT..',
    'JJJ.OO.SS.',
    'IIIIOOSS..',
  ],
}
```

The numbers and colours you need are in `src/config.js`. It's read-only, and already imported at the top of both of your files. Want to see how? Open the folder above the editor and choose **Imports**. Pick `src/config.js`. Follow a line number to see a file that uses it. The back arrow beside the folder brings you home.

| Name | Value | Meaning |
| --- | --- | --- |
| `COLS`, `ROWS` | `10`, `20` | The size of the well, in cells |
| `CELL` | `30` | The size of one cell, in pixels |
| `GAP` | `1` | Pixels left unpainted on each side of a cell |
| `BACKGROUND` | a dark colour | Shows through the gaps |
| `EMPTY` | a slightly lighter colour | The paint for a cell with nothing in it |

## Your task

### 1. `createGrid()` in `src/grid.js`

Returns a new, empty well.

| Rule | Details |
| --- | --- |
| Shape | An array of `ROWS` rows. Each row is an array of `COLS` cells |
| Contents | Every cell is `null` |
| Rows | Every row is its own array. Changing one row must not change another |
| Fresh | Each call returns a new grid |

### 2. `drawCell(ctx, col, row, color)` in `src/render.js`

Paints one cell in the given colour.

| Rule | Details |
| --- | --- |
| Where | The square belonging to that cell: column `col` across, row `row` down, `CELL` pixels per cell |
| Gap | Leave `GAP` pixels unpainted on **all four** sides of the square |
| Nothing else | Don't paint outside that cell |

```js
drawCell(ctx, 0, 0, '#f2a65a'); // the top-left cell
drawCell(ctx, 9, 19, '#5aa9e6'); // the bottom-right cell
```

### 3. `drawGrid(ctx, grid)` in `src/render.js`

Paints the whole well from a grid.

| Step | Details |
| --- | --- |
| First | Fill the whole canvas, `COLS * CELL` wide and `ROWS * CELL` tall, with `BACKGROUND` |
| Then, for every cell | A cell holding `null` is painted in `EMPTY`. Any other cell is painted in the colour it holds |
| Never | Change the grid. Drawing only reads |

Use your own `drawCell` for the cells.

Press **Submit** when the preview looks right. The tests check the picture, not how you drew it.

## Hints

### The preview says createGrid returned nothing
A function with no `return` gives back `undefined`. What should the last line of `createGrid` be?

### A whole column fills when I click one cell
Click one cell in the preview and watch. If every row changes together, how many row arrays did you really make? Look for the place where one row is created, and ask how many times that line runs.

### My cells are in the wrong place
Try `drawCell(ctx, 3, 0, 'red')` in your head: column 3, row 0. Should that square be near the top or near the left edge? Which of `col` and `row` becomes `x`?

### The gap is only on two sides
If the square starts `GAP` pixels in from the left and its width is `CELL - GAP`, where does its right edge land? How much narrower than the cell must it be to leave a gap on **both** sides?

### Everything is one colour, or nothing shows
Paint covers what's under it. Which has to come first: the background, or the cells?

### How do I look at every cell?
The lesson's last code block counts filled cells with a loop inside a loop. What would you do at each cell here, where that one adds 1?
