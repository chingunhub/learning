---
title: 'Locking and clearing rows'
minutes: 14
---

Your piece lands, and then it just sits there. Nothing else ever comes. A real game does three things at that moment: the piece becomes **part of the well**, any **full rows disappear**, and a **new piece** starts at the top.

Each of the three is a few lines, and each one uses something you already built.

## The piece and the well are two different things

Up to now the game has kept two separate things, and drawn one on top of the other:

| Question | The piece in play | The well |
| --- | --- | --- |
| Stored as | One object: `shape`, `color`, `row`, `col` | The grid: a colour or `null` in every cell |
| Can it move? | Yes, by changing `row` and `col` | No. A cell just holds what it holds |
| Drawn by | `drawPiece` | `drawGrid` |

A landed piece has to cross from the left column to the right one. That crossing is called **locking**.

## Locking is copying

To lock a piece, write its colour into each grid cell it covers. That's all.

```viz-grid
{
  title: 'Locking a T piece. The dashed box is the piece; the grid is everything else.',
  labels: 'index',
  size: 30,
  rows: ['......', '......', '......', '......', 'J....L', 'JOO.LL'],
  steps: [
    { caption: 'The T has landed. It is still a **piece**: an object with `row: 3, col: 2`. The grid cells under it hold `null`.', rows: ['......', '......', '......', '...T..', 'J.TTTL', 'JOO.LL'], box: [3, 2, 3] },
    { caption: 'Take its cells from `pieceCells`: (3, 3), (4, 2), (4, 3), (4, 4).', rows: ['......', '......', '......', '...T..', 'J.TTTL', 'JOO.LL'], box: [3, 2, 3], mark: [[3, 3], [4, 2], [4, 3], [4, 4]] },
    { caption: 'For each one: `grid[row][col] = piece.color`. Four cells of the grid now hold the T\'s colour.', rows: ['......', '......', '......', '...T..', 'J.TTTL', 'JOO.LL'], mark: [[3, 3], [4, 2], [4, 3], [4, 4]] },
    { caption: 'The piece object is finished with. The picture looks the same, but now it is the **grid** that remembers those four blocks.', rows: ['......', '......', '......', '...T..', 'J.TTTL', 'JOO.LL'] },
  ],
}
```

Two things come for free:

- **Drawing.** `drawGrid` already paints any cell that holds a colour. A locked piece shows up without a line of new drawing code.
- **Collision.** `collides` already treats any cell that isn't `null` as solid. The next piece will land on this one without a line of new collision code.

That's what you get for keeping one source of truth. The grid is the well, and everything reads the grid.

> [!NOTE] Cells above the top
> A piece can lock with a cell above the top of the well, at `row: -1`. There's no such row in the grid, so that cell is simply not written. Skip it and write the rest.

## When does a piece lock?

In the last step, `tryMove` returned `true` or `false`, and gravity ignored the answer. Now the answer matters:

| Who asked for the move down | It failed. What then? |
| --- | --- |
| **Gravity**, from `update` | The piece has landed: **lock it** |
| The player, with the down key | Nothing. The piece just doesn't move |

Only gravity locks. That gives the player a moment: a piece that touches down can still be slid left or right until the next gravity tick comes round.

```quiz
Q: A piece is resting on the floor. The player presses left, and there is a wall there, so the move fails. Does the piece lock?
- [ ] Yes, any failed move locks the piece
- [x] No, only a failed move **down by gravity** locks it
- [ ] Yes, because it is on the floor
> A failed sideways move tells you about the wall, not about landing. And being on the floor is not enough either: the lock happens when gravity next tries to pull the piece down and can't.
```

## A full row

A row is full when none of its cells is `null`. Arrays have a method that asks exactly that kind of question:

```js trace
const row = ['#f2a65a', '#7bd389', null, '#5aa9e6'];

const full = row.every((cell) => cell !== null);

console.log(full);
```

Watch how many times JavaScript calls the little function inside `every`. Does the last cell get a turn? Replace `null` with another colour and run it again.

`every` calls your function on each item and answers `true` only if it was true for **all** of them. One `null` anywhere and the row is not full.

## Removing a row

Here is where storing the well as **an array of rows** pays off. Clearing a row means two small steps:

```js
grid.splice(row, 1);                       // take that row out of the array
grid.unshift(new Array(COLS).fill(null));  // put a new, empty row on top
```

| Method | What it does |
| --- | --- |
| `grid.splice(i, 1)` | Removes 1 item at index `i`. Everything after it moves up one index |
| `grid.unshift(x)` | Adds `x` at the **front**. Everything moves along one index |

Nothing has to be "moved down" cell by cell. Take a row out of the middle, add one at the top, and every row above the gap now has an index one higher. A higher row index is lower on the screen. The stack has fallen.

```viz-grid
{
  title: 'Clearing row 4',
  labels: 'index',
  size: 30,
  rows: ['......', '......', '..S...', '.SS.Z.', 'IIIIZZ', 'JJ.OOZ'],
  steps: [
    { caption: 'Row 4 has no `null` in it: it is **full**. Row 5 has a hole, so it stays.', rows: ['......', '......', '..S...', '.SS.Z.', 'IIIIZZ', 'JJ.OOZ'], mark: [[4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [4, 5]] },
    { caption: '`grid.splice(4, 1)` takes the row out. The grid is one row short for a moment: 5 rows.', rows: ['......', '......', '..S...', '.SS.Z.', 'JJ.OOZ'] },
    { caption: '`grid.unshift(...)` adds an empty row at the top. 6 rows again, and everything that was above row 4 is now one row lower.', rows: ['......', '......', '......', '..S...', '.SS.Z.', 'JJ.OOZ'] },
  ],
}
```

> [!WARNING] A new array every time
> The row you add has to be a **new** array, made on the spot. You met this in step 1: if two rows of the grid are the same array, a block written into one appears in both. Don't keep one empty row around and add it twice.

## Removing while you loop

A grid can have several full rows at once, so you check every row. There's a classic bug waiting here, and it depends on which way you walk.

Say rows 18 and 19 are both full, and you walk **upwards** from the bottom:

| Step | What happens | The grid now |
| --- | --- | --- |
| Look at row 19 | Full. Remove it, add a row on top | The old row 18 has slid **down into index 19** |
| Move on to row 18 | This is the old row 17 | The old row 18 was never looked at |

A full row is left behind. The loop moved on, and the row it should have checked next moved into the place it had just left.

Walk **downwards** from the top and the problem doesn't come up:

| Step | What happens | The grid now |
| --- | --- | --- |
| Look at row 18 | Full. Remove it, add a row on top | Only rows **above** 18 moved, and you have checked those |
| Move on to row 19 | Still the same row 19 as before | Full. Remove it |

Removing a row only shifts the rows above it. Going top to bottom, the rows above are the ones you've finished with.

```quiz
Q: You clear row 10. Which rows of the grid now sit at a different index than before?
- [ ] Rows 11 to 19, which moved up
- [x] Rows 0 to 9, which moved down by one
- [ ] All of them
> The rows below the cleared one don't move at all. The rows above it each slide down one index, and the new empty row becomes row 0.
```

Try to catch that off-by-one bug in motion. First test two neighbouring rows. Could a test with a row between them give you a false sense of security?

```viz pack
{}
```

## Count them

The function that clears rows should say **how many** it cleared. The game keeps a running total of lines, and later the score will depend on whether a piece cleared one row or four at once.

```js
const cleared = clearRows(game.grid); // 0, 1, 2, 3 or 4
game.lines += cleared;
```

## The next piece, and the end of the game

After locking and clearing, a new piece starts at the top: `createPiece` from step 2, with a type picked at random. For now the picking is supplied for you. A later step replaces it with something fairer.

One last question, and you already own the function that answers it. What if the new piece doesn't fit where it starts?

```js
if (collides(game.grid, game.piece)) {
  game.over = true; // the stack has reached the top
}
```

That is the whole of "game over" for now: a flag. Once it's set, `update` should do nothing at all.

## The order matters

Landing is four things in a fixed order:

```viz-flow
{
  colWidth: 180,
  rowHeight: 96,
  nodes: [
    { id: 'lock', label: 'Lock', sub: 'piece into the grid', col: 0, row: 0, color: '#5aa9e6' },
    { id: 'clear', label: 'Clear', sub: 'full rows, and count', col: 1, row: 0, color: '#f2a65a' },
    { id: 'spawn', label: 'Spawn', sub: 'a new piece on top', col: 2, row: 0, color: '#7bd389' },
    { id: 'over', label: 'Fits?', sub: 'if not, game over', col: 3, row: 0, color: '#f06c9b' },
  ],
  edges: [
    { from: 'lock', to: 'clear' },
    { from: 'clear', to: 'spawn' },
    { from: 'spawn', to: 'over' },
  ],
  steps: [
    { focus: ['lock'], caption: '**Lock** first. Until the piece is in the grid, the rows it completes aren\'t full yet.' },
    { focus: ['lock>clear', 'clear'], caption: '**Clear** next, and add the count to the game\'s lines.' },
    { focus: ['clear>spawn', 'spawn'], caption: '**Spawn** after clearing. A clear can open up room at the top.' },
    { focus: ['spawn>over', 'over'], caption: 'Only then ask if the new piece **fits**. Asking before the clear could end a game that the clear had just saved.' },
  ],
}
```

```quiz
Q: A piece lands and fills the last hole in the bottom row. Why does clearing have to come after locking?
- [ ] Because `splice` only works on locked rows
- [x] Because until the piece is written into the grid, that row still has a `null` in it
- [ ] It doesn't matter, the result is the same
> The piece in play isn't in the grid. `clearRows` looks only at the grid, so it can't see the piece until locking has copied it in.
```

Next you'll write all of it: lock, clear, count, spawn and the game-over flag. After this drill you have a game you can actually lose.

```checkpoint
Q: The first column of a shape is all zeroes. Its box begins in column −1. The occupied cells fit in the empty well. Why should that move work?
L: m02/l4-movement-and-collision
- [x] Only occupied cells have to fit
- [ ] Negative array indices wrap to the far wall
- [ ] The browser clips the picture at the edge
> An empty margin has no blocks that can hit a wall. Test the four occupied cells.
---
Q: You walk from the floor upwards. Removing a full row and adding an empty row at the top brings another full row to the same index. Where should you look next?
L: m02/l5-locking-and-clearing
- [x] At that same index
- [ ] One row nearer the top
- [ ] One row nearer the floor
> A new row has just arrived at the index you checked. Moving the index straight away skips a possible clear.
---
Q: A new piece overlaps a cell that is about to vanish in a clear. Which order lets the player survive?
L: m02/l5-locking-and-clearing
- [x] Lock, remove full rows, then test the new piece
- [ ] Lock, test the new piece, then remove rows
- [ ] Test the new piece against the falling one before locking
> A blocked spawn is a question about the board the next piece actually inherits.
```
