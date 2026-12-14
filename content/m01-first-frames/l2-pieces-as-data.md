---
title: 'Pieces as data'
minutes: 12
---

You have a well. Now it needs something to fall into it. This lesson is about describing a piece with **data**: a small grid for its shape and two numbers for where it is. Once that's settled, drawing a piece is a few lines, and so is everything else you'll do with one.

## Seven pieces, four blocks each

Take four squares and join them edge to edge. There are exactly seven ways to do it, if you count mirror images as different. Those are the seven pieces of every falling-block game. They're named after the letters they look like.

```viz-grid
{
  title: 'The seven pieces, each in its box',
  size: 22,
  boards: [
    { title: 'I', rows: ['....', 'IIII', '....', '....'], box: [0, 0, 4] },
    { title: 'O', rows: ['OO', 'OO'], box: [0, 0, 2] },
    { title: 'T', rows: ['.T.', 'TTT', '...'], box: [0, 0, 3] },
    { title: 'S', rows: ['.SS', 'SS.', '...'], box: [0, 0, 3] },
    { title: 'Z', rows: ['ZZ.', '.ZZ', '...'], box: [0, 0, 3] },
    { title: 'J', rows: ['J..', 'JJJ', '...'], box: [0, 0, 3] },
    { title: 'L', rows: ['..L', 'LLL', '...'], box: [0, 0, 3] },
  ],
}
```

## A shape is a small grid

You already know how to store a grid of cells: an array of rows. A shape is the same idea, only tiny, and it holds `1` for "there's a block here" and `0` for "nothing here".

```js trace
const T = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
];

const bump = T[0][1];
const corner = T[0][0];
console.log(bump, corner);
```

Try moving the 1 in the first row one place to the right. Before running it again, name the two cells the code will read. Which one changed?

A grid of numbers like this is called a **matrix**. That word will come back when you rotate pieces, because rotating a piece is nothing more than rearranging this matrix.

Read it exactly like the well: `shape[row][col]`, row first.

> [!NOTE] Why the empty row?
> The T only needs two rows, so why store three? Because every shape lives in a **square box**: 3×3 for most pieces, 4×4 for the I, 2×2 for the O. A square can be turned a quarter-turn and still fit in itself, and the empty space says where the piece sits inside the box while it turns. You'll be glad of it in drill 6.

```quiz
Q: In the T matrix above, what is `T[1][2]`?
- [x] `1`: the right-hand end of the bar
- [ ] `0`: an empty corner
- [ ] `undefined`: there is no row 1
> Row 1 is the second row, `[1, 1, 1]`, and column 2 is its third cell. Row first, then column, just like the well.
```

## A piece is a shape and a position

The matrix says what a piece looks like. It doesn't say where the piece **is**. For that you need two more numbers: the row and column of the well where the **top-left corner of the box** sits.

```js
const piece = {
  type: 'T',
  shape: T,          // the matrix
  color: '#5aa9e6',
  row: 2,            // where the box's top-left corner is, in the well
  col: 3,
};
```

Moving a piece never touches its shape. It only changes `row` and `col`.

```viz-grid
{
  title: 'The dashed box is the piece\'s matrix. piece.row and piece.col say where its corner is.',
  labels: 'index',
  size: 30,
  rows: ['........', '........', '........', '........', '........', '........'],
  steps: [
    { caption: '`row: 2, col: 3`. The box\'s top-left corner sits on the well\'s cell at row 2, column 3.', rows: ['........', '........', '....T...', '...TTT..', '........', '........'], box: [2, 3, 3] },
    { caption: '`col` goes down to 2: the whole box slides **left** one cell. The matrix hasn\'t changed.', rows: ['........', '........', '...T....', '..TTT...', '........', '........'], box: [2, 2, 3] },
    { caption: '`row` goes up to 3: the box slides **down** one cell. Falling is just `row + 1`.', rows: ['........', '........', '........', '...T....', '..TTT...', '........'], box: [3, 2, 3] },
    { caption: 'The corner cell itself can be empty, as it is for the T. `row` and `col` place the **box**, not a block.', rows: ['........', '........', '........', '...T....', '..TTT...', '........'], box: [3, 2, 3], mark: [[3, 2]] },
  ],
}
```

## From the matrix to the well

Here is the one piece of grid maths that the whole game leans on. A block at `shape[r][c]` covers this cell of the well:

| Axis | In the matrix | Add | In the well |
| --- | --- | --- | --- |
| Row | `r` | `piece.row` | `piece.row + r` |
| Column | `c` | `piece.col` | `piece.col + c` |

The matrix position is **local**: it's measured from the box's own corner. Adding the piece's position makes it **global**: measured from the well's corner.

```viz-grid
{
  title: 'A T piece at row 2, col 3. Each 1 in the matrix becomes one cell of the well.',
  labels: 'index',
  size: 30,
  rows: ['........', '........', '....T...', '...TTT..', '........', '........'],
  box: [2, 3, 3],
  steps: [
    { caption: 'The matrix has a `1` at `shape[0][1]`. In the well that\'s row `2 + 0`, column `3 + 1`: the cell **(2, 4)**.', mark: [[2, 4]] },
    { caption: '`shape[1][0]` is a `1`. Row `2 + 1`, column `3 + 0`: the cell **(3, 3)**.', mark: [[3, 3]] },
    { caption: '`shape[1][1]` → **(3, 4)**, and `shape[1][2]` → **(3, 5)**.', mark: [[3, 4], [3, 5]] },
    { caption: '`shape[0][0]` is a `0`, so the well\'s cell (2, 3) is **not** part of the piece, even though the box covers it.', mark: [[2, 3]] },
    { caption: 'Four `1`s, four cells: (2, 4), (3, 3), (3, 4), (3, 5). Drawing, collision and locking all start from this list.', mark: [[2, 4], [3, 3], [3, 4], [3, 5]] },
  ],
}
```

```quiz
Q: A piece is at `row: 5, col: 2`. Its matrix has a `1` at `shape[1][2]`. Which cell of the well does that block cover?
- [ ] Row 7, column 3
- [x] Row 6, column 4
- [ ] Row 1, column 2
> Rows add to rows and columns to columns: `5 + 1 = 6` and `2 + 2 = 4`. The first option added them crosswise, and the third forgot the piece's position.
```

Try sending a **zero** outside this little well. Then slide the same piece until a **one** crosses the edge. Which coordinates would you still include in the list?

```viz coordinates
{}
```

## Drawing a piece

You wrote `drawCell(ctx, col, row, color)` in the last drill, and it doesn't care whether the cell belongs to the grid or to a piece. So drawing a piece is: find its four cells, and call `drawCell` for each one in the piece's colour.

The order of painting matters here too. The grid goes first and the piece on top, so the piece appears to float over the empty cells:

```js
drawGrid(ctx, grid);    // the well, and everything that has landed
drawPiece(ctx, piece);  // the piece in play, on top
```

The falling piece is **not** in the grid. It only gets written into the grid when it lands, which is drill 5. Until then it's a separate object that's drawn over the top.

## Where a new piece appears

A new piece starts at the top of the well, in the middle. The top is easy: `row: 0`.

For the middle, think of the columns the box **doesn't** use. A 3-wide box in a 10-wide well leaves 7 columns. Put half on each side. Seven doesn't split evenly, so round down: 3 on the left, 4 on the right. The piece starts at `col: 3`.

```viz-grid
{
  title: 'Centred: leftover columns split in two, rounded down',
  size: 22,
  boards: [
    { title: '3 wide → col 3', rows: ['....T.....', '...TTT....', '..........'], box: [0, 3, 3] },
    { title: '4 wide → col 3', rows: ['..........', '...IIII...', '..........', '..........'], box: [0, 3, 4] },
    { title: '2 wide → col 4', rows: ['....OO....', '....OO....'], box: [0, 4, 2] },
  ],
}
```

`Math.floor(n)` is the rounding-down function: `Math.floor(3.5)` is `3`.

```quiz
Q: The I piece is drawn in a 4×4 box with its blocks in the **second** row. A new I piece has `row: 0`. Which row of the well do its blocks appear in?
- [ ] Row 0
- [x] Row 1
- [ ] Row 4
> `row` places the box, and the blocks are at `shape[1][…]`, so they land on well row `0 + 1`. The top row of the box is empty space.
```

Next you'll write the shapes, a function that makes a piece, a function that lists its cells, and a function that draws it. The preview will let you flip through all seven.
