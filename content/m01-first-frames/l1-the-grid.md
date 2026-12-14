---
title: 'The grid, and drawing it'
minutes: 12
---

You paint a block on the screen. For one frame it looks perfect. Then the game draws again and your block is gone. Where should you have put it?

```viz redraw
```

The **grid** is the data the game remembers. The **canvas** is the picture you see. Game rules change the data. Drawing reads it and paints a new picture. A block you paint directly on the canvas disappears because the next redraw has no record of it.

Choose **Reset**, then **One row**. Stop just before the orange square changes. Find the empty cell on the grid that tells the drawing code to erase it. Those two numbers below the canvas are pixel coordinates. By the end of this lesson you’ll be able to calculate them.

## The well is a grid of cells

The playing area is called the **well**. Ours is **10 cells wide and 20 cells tall**. Each cell is either empty or filled with a colour.

Here’s a small one, 6 wide and 5 tall. Predict the numbers of the lone blue square at the top of the stack. Select it to check. You can also choose **Inspect a cell** and move with the arrow keys.

```viz-grid
{
  title: 'Rows are numbered down, columns across. Both start at 0.',
  labels: 'index',
  size: 34,
  rows: [
    '......',
    '......',
    '....T.',
    'J..TTT',
    'JJJ.OO',
  ],
}
```

## A grid is an array of rows

In code the grid is an array, and each item in it is one **row**. A row is an array too, with one item per **cell**. An empty cell holds `null`. A filled cell holds its colour.

```js trace
const grid = [
  [null, null,      null, null],
  [null, null,      null, null],
  [null, '#5aa9e6', null, null],
];

const row = grid[2];    // the third row
const paint = row[1];   // the second cell in it
console.log(grid[2][1] === paint);
```

You reach a cell in two steps: first pick the row, then pick the cell inside it.

```viz-grid
{
  title: 'grid[row][col]',
  labels: 'index',
  size: 34,
  rows: [
    '......',
    '......',
    '....T.',
    'J..TTT',
    'JJJ.OO',
  ],
  steps: [
    { caption: '`grid` is the whole thing: an array of 5 rows.' },
    { caption: '`grid[3]` picks **one row**: the fourth from the top, because counting starts at 0.', mark: [[3,0],[3,1],[3,2],[3,3],[3,4],[3,5]] },
    { caption: '`grid[3][0]` picks **one cell** in that row: the first one. It holds a colour.', mark: [[3,0]] },
    { caption: '`grid[3][1]` is the next cell along. It holds `null`, so it\'s empty.', mark: [[3,1]] },
    { caption: '`grid[0][5]` is the top-right corner: row 0, column 5.', mark: [[0,5]] },
  ],
}
```

> [!WARNING] Row first
> It's `grid[row][col]`: **down, then across**. That is the opposite of the `(x, y)` order you know from maths, and swapping them is the most common grid bug there is. In this course a cell is always named with `row` and `col`, never `x` and `y`. Those two letters are saved for pixels.

```quiz
Q: In a well 10 wide and 20 tall, which cell is `grid[19][0]`?
- [ ] The top-right corner
- [x] The bottom-left corner
- [ ] It doesn't exist: 19 is too big for a column
> The first number is the row. Rows run from 0 at the top to 19 at the bottom, so row 19 is the floor, and column 0 is the left wall.
```

## Building an empty grid

Nobody types 200 `null`s by hand. You build a row, push it, and repeat:

```js trace
// A tiny grid: 3 rows of 4 cells, all 0.
const grid = [];
for (let row = 0; row < 3; row++) {
  grid.push(new Array(4).fill(0));
}
console.log(grid.length);
```

Choose **Step through** and watch the array grow. Before the last check, predict the value of `row` that will end the loop. You can change the numbers in **Edit example** without affecting your drill.

`new Array(4).fill(0)` makes one new row, `[0, 0, 0, 0]`. The loop runs it three times, so you get **three separate rows**.

There is a shorter version that looks right and isn't:

```compare
--- ✘ One row, used three times
const row = new Array(4).fill(0);
const grid = new Array(3).fill(row);

grid[0][1] = 7;
// grid[1][1] is 7 too. So is grid[2][1].
--- ✔ Three rows
const grid = [];
for (let row = 0; row < 3; row++) {
  grid.push(new Array(4).fill(0));
}

grid[0][1] = 7;
// Only grid[0][1] changed.
```

`fill(row)` doesn't copy the row. It puts **the same array** in every slot, so the grid has three names for one row. Try writing to a second column below. Both grids get the same assignment. Before you click, predict how many blue cells each will gain.

```viz rows
```

```quiz
Q: A game has this bug: a piece locks into the bottom row, and the same blocks show up in **every** row. What's the likely cause?
- [ ] The drawing code paints each row 20 times
- [x] Every row of the grid is the same array
- [ ] The canvas wasn't cleared
> When every row is one shared array, writing to "the bottom row" writes to all of them. The drawing is innocent: it shows the grid exactly as it is.
```

## The canvas

A `<canvas>` is a rectangle of pixels on the page. You don't draw on it directly. You ask it for a **context**, usually called `ctx`, and the context has the drawing commands.

```js trace
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');

// Choose the paint.
ctx.fillStyle = '#5aa9e6';
// Give x, y, width and height.
ctx.fillRect(60, 30, 30, 30);

ctx.fillStyle = '#f2a65a';
ctx.fillRect(90, 30, 30, 30);
console.log(canvas.width, canvas.height);
```

**Try your first edit.** Choose **Step through**, then use the arrow beside the canvas to paint each square. Click the blue square. Which line made it blue, and which line actually painted it?

Now choose **Pin run** and **Edit example**. Change the orange square’s first number from `90` to `60` and run again. Predict which colour you'll see. Switch between **Pinned** and **Current** at the first difference, then step back once. Where did the blue go?

Trace gives you a 300 × 150 practice canvas for rectangles. The faint grid every 30 pixels is a measuring guide. It doesn’t come from your code.

Keep these two lines handy. You’ll use them in the drill.

| Command | What it does |
| --- | --- |
| `ctx.fillStyle = colour` | Sets the paint for every fill that follows, until you change it |
| `ctx.fillRect(x, y, width, height)` | Paints a filled rectangle. `x, y` is its **top-left corner** |

Canvas positions are in pixels, measured from the **top-left corner of the canvas**. `x` grows to the right and `y` grows **downwards**, which matches rows being numbered downwards.

> [!NOTE] A canvas forgets
> `fillRect` changes pixels and that's all. The canvas doesn't remember "a rectangle"; you can't move it or delete it later. To change the picture you paint again, on top. That's why games repaint everything, every frame, from the data.

In the drills, the preview page makes the canvas for you and hands your functions a `ctx`.

## From a cell to pixels

Every cell is a square, `CELL` pixels on each side. Ours is 30. So the cell in column 2 starts 2 cells in from the left, which is 60 pixels:

| Axis | Formula | Row 1, column 2 |
| --- | --- | --- |
| `x` (across) | `col * CELL` | `2 * 30 = 60` |
| `y` (down) | `row * CELL` | `1 * 30 = 30` |

```viz-grid
{
  title: 'The same grid, measured in pixels (CELL = 30)',
  labels: 'px',
  size: 44,
  rows: [
    '.....',
    '..T..',
    '.....',
  ],
  steps: [
    { caption: 'The numbers along the edges are now **pixels**: each cell is 30 wide and 30 tall.' },
    { caption: 'The cell at **row 1, column 2**. Its top-left corner is at `x = 60`, `y = 30`.', mark: [[1,2]] },
    { caption: 'Notice the swap. The **column** gives `x`, and the **row** gives `y`. A cell is "row, col"; a pixel is "x, y".', mark: [[1,2]] },
  ],
}
```

```quiz
Q: `CELL` is 30. Which call paints the whole square of the cell at row 4, column 2?
- [ ] `ctx.fillRect(120, 60, 30, 30)`
- [x] `ctx.fillRect(60, 120, 30, 30)`
- [ ] `ctx.fillRect(2, 4, 30, 30)`
> `x` comes from the column: `2 * 30 = 60`. `y` comes from the row: `4 * 30 = 120`. The first option has them swapped, and the third forgot to multiply.
```

## Gaps make the grid lines

If every cell is painted edge to edge, neighbours of the same colour melt into one blob. The fix needs no new command: paint each square a little **smaller** than its cell, and let the background show through the gaps.

With a 1-pixel gap on every side, the cell at row 1, column 2 is painted like this:

```js
// The cell's own square starts at x = 60, y = 30 and is 30 wide.
ctx.fillRect(61, 31, 28, 28);
```

It starts 1 pixel further in, on both axes. It's 28 wide, not 29, because the gap comes off **both** sides: one pixel on the left and one on the right.

## Painting the whole grid

Later paint covers earlier paint, so the order matters:

1. Fill the **whole canvas** with the background colour. This also wipes the last frame.
2. Paint **every cell** on top, the empty ones too, in a slightly lighter colour. That's what makes the grid visible before a single block has landed.

Visiting every cell takes a loop inside a loop: the outer one walks down the rows, the inner one walks across a row.

```js trace
const grid = [
  [null, '#5aa9e6', null],
  ['#7bd389', null, '#7bd389'],
];

// How many cells are filled?
let filled = 0;
for (let row = 0; row < grid.length; row++) {
  for (let col = 0; col < grid[row].length; col++) {
    if (grid[row][col] !== null) filled++;
  }
}
console.log(filled);
```

Set a prediction first. How many times will the inner `if` run? How many times will `filled` change? Use the line numbers in **Step through** to visit the same line more than once.

You'll use this exact shape of loop again and again: to draw, to check for collisions, to find full rows.

Next you'll write the three functions behind the picture: one that builds the grid, one that paints a cell, and one that paints the well. The preview beside the editor shows the canvas as you type.
