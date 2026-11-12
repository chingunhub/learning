---
title: 'The grid, and drawing it'
minutes: 12
---

A falling-block game is two things that are easy to mix up: a **grid** that remembers what is where, and a **picture** of that grid. The game only ever changes the grid. Drawing only ever reads it. Keep those two apart and every later step gets simpler.

```viz-flow
{
  colWidth: 200,
  nodes: [
    { id: 'rules', label: 'Game rules', sub: 'move, lock, clear', col: 0, row: 0, color: '#f2a65a' },
    { id: 'grid', label: 'The grid', sub: 'plain data', col: 1, row: 0, color: '#5aa9e6' },
    { id: 'draw', label: 'Drawing', sub: 'reads, never writes', col: 2, row: 0, color: '#7bd389' },
    { id: 'canvas', label: 'Canvas', sub: 'pixels', col: 3, row: 0, color: 'neutral' },
  ],
  edges: [
    { from: 'rules', to: 'grid', label: 'change' },
    { from: 'grid', to: 'draw', label: 'read' },
    { from: 'draw', to: 'canvas', label: 'paint' },
  ],
  steps: [
    { focus: ['grid'], caption: 'The **grid** is the truth about the game: which cells are filled, and with what. It is an ordinary JavaScript array.' },
    { focus: ['rules', 'rules>grid'], caption: 'The **rules** are the only code that changes it. You\'ll write them from drill 4 on.' },
    { focus: ['grid>draw', 'draw', 'draw>canvas', 'canvas'], caption: '**Drawing** turns the grid into pixels. It never changes the grid, so you can call it as often as you like. This lesson is about these two boxes.' },
  ],
}
```

## The well is a grid of cells

The playing area is called the **well**. Ours is **10 cells wide and 20 cells tall**. Each cell is either empty or filled with a colour.

Here's a small one, 6 wide and 5 tall, with the numbers you'd use to find a cell:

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

```js
const grid = [
  [null, null,      null, null],
  [null, null,      null, null],
  [null, '#5aa9e6', null, null],
];

grid[2];    // the third row: [null, '#5aa9e6', null, null]
grid[2][1]; // '#5aa9e6'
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

```js
// A tiny grid: 3 rows of 4 cells, all 0.
const grid = [];
for (let row = 0; row < 3; row++) {
  grid.push(new Array(4).fill(0));
}
```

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

`fill(row)` doesn't copy the row. It puts **the same array** in every slot, so the grid has three names for one row. Fill one cell and a whole column lights up:

```viz-grid
{
  title: 'After filling one cell: grid[0][1]',
  size: 30,
  boards: [
    { title: '✘ shared row', rows: ['.T..', '.T..', '.T..'], note: 'one row, seen three times' },
    { title: '✔ separate rows', rows: ['.T..', '....', '....'], note: 'three rows' },
  ],
}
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

```js
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');

ctx.fillStyle = '#5aa9e6';     // choose the paint
ctx.fillRect(60, 30, 30, 30);  // paint a rectangle: x, y, width, height
```

Two commands are enough for this whole lesson:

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

| | Formula | Row 1, column 2 |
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

```js
// How many cells are filled?
let filled = 0;
for (let row = 0; row < grid.length; row++) {
  for (let col = 0; col < grid[row].length; col++) {
    if (grid[row][col] !== null) filled++;
  }
}
```

You'll use this exact shape of loop again and again: to draw, to check for collisions, to find full rows.

Next you'll write the three functions behind the picture: one that builds the grid, one that paints a cell, and one that paints the well. The preview beside the editor shows the canvas as you type.
