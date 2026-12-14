---
title: 'Drill: a piece in the well'
kind: forge
workspace: blockfall
env: node
summary: Write the seven shapes as matrices, place a piece, and draw it.
focus: ['src/pieces.js', 'src/render.js']
parts:
  - { title: "Describe the seven shapes", file: src/pieces.js, symbol: SHAPES }
  - { title: "Start a piece", file: src/pieces.js, symbol: createPiece }
  - { title: "List the occupied cells", file: src/pieces.js, symbol: pieceCells }
  - { title: "Draw a piece", file: src/render.js, symbol: drawPiece }
readonly: ['src/config.js', 'preview.js']
preview: preview.js
needs: [m01/l2-pieces-as-data, m01/l1-the-grid]
---

Your well is on screen. Now you'll put a piece in it. There's a new file, `src/pieces.js`, and you'll add one function to the `src/render.js` you wrote in the last drill.

The preview draws your well and then your piece on top. Use its buttons to **switch between the seven pieces** and to **nudge the piece around**. The dashed square is the piece's box, so you can see your matrix and your position maths at work.

When you’ve written `drawPiece`, open **Trace** and jump through the four drawing calls. Click a block to find the line that painted it. Change the T to an L in **Edit example**. Which block will land on the canvas first?

## Your task

### 1. `SHAPES` in `src/pieces.js`

Each shape is a square matrix: `1` for a block, `0` for empty. `T` and `I` are written for you. Write the other five from this picture, each in the box shown:

```viz-grid
{
  title: 'Write these five. The dashed square is the matrix.',
  size: 24,
  boards: [
    { title: 'O · 2×2', rows: ['OO', 'OO'], box: [0, 0, 2] },
    { title: 'S · 3×3', rows: ['.SS', 'SS.', '...'], box: [0, 0, 3] },
    { title: 'Z · 3×3', rows: ['ZZ.', '.ZZ', '...'], box: [0, 0, 3] },
    { title: 'J · 3×3', rows: ['J..', 'JJJ', '...'], box: [0, 0, 3] },
    { title: 'L · 3×3', rows: ['..L', 'LLL', '...'], box: [0, 0, 3] },
  ],
}
```

### 2. `createPiece(type)` in `src/pieces.js`

Returns a new piece of that type, where a new piece appears: at the top, in the middle.

| Field | Value |
| --- | --- |
| `type` | The letter passed in, such as `'T'` |
| `shape` | That type's matrix from `SHAPES` |
| `color` | That type's colour from `COLORS` (in `src/config.js`) |
| `row` | `0` |
| `col` | Centred: half of the columns the box doesn't use, rounded down |

```js
createPiece('T'); // { type: 'T', shape: [[0,1,0],[1,1,1],[0,0,0]], color: '#5aa9e6', row: 0, col: 3 }
```

### 3. `pieceCells(piece)` in `src/pieces.js`

Returns the cells of the well that the piece covers, as an array of `{ row, col }` objects: one for each `1` in its matrix. The order doesn't matter.

```js
pieceCells({ shape: SHAPES.T, row: 2, col: 3 });
// [{ row: 2, col: 4 }, { row: 3, col: 3 }, { row: 3, col: 4 }, { row: 3, col: 5 }]
```

It must work for any position, including ones that hang off the edge of the well. A piece at `col: -1` has cells in column `-1`. Deciding what's allowed is a later drill's job.

### 4. `drawPiece(ctx, piece)` in `src/render.js`

Open `src/render.js`, the file you already wrote, and add this function. Remember to `export` it.

| Rule | Details |
| --- | --- |
| What | Paint each of the piece's cells in `piece.color` |
| How | Reuse `pieceCells` and your own `drawCell`. You'll need to import `pieceCells` at the top of the file |
| Nothing else | Don't paint the `0`s of the matrix, and don't repaint the well |

## Try it in play

Move the T one column left. Each occupied cell’s column should shrink by one. Its row and the pattern inside the box should stay the same. Turn that observation into a check for `pieceCells`.

## Hints

### Which way round is a matrix?
Each inner array is one **row** of the picture, read left to right. The first inner array is the top row. How many inner arrays does a 3×3 box need, even if its bottom row is empty?

### S and Z look the same to me
Look at the top row of each in the picture. On which side is the empty cell?

### Centring
A 3-wide box in a 10-wide well leaves how many columns unused? If half of them go on the left, where does the box start? The width of the box is the length of a row of its matrix.

### pieceCells returns the wrong cells
For a `1` at `shape[r][c]`, the lesson's table gives the well's row and column. Are you adding `piece.row` to the row and `piece.col` to the column, or have they crossed over?

### pieceCells returns too many cells
A 3×3 matrix has nine entries. Which of them should produce a cell?

### The tests say drawPiece is not a function
Is it in `src/render.js`, and does the line start with `export`?

### drawPiece draws in the wrong place
`pieceCells` gives you `{ row, col }`. In what order does your `drawCell` take them?
