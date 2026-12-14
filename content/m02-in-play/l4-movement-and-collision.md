---
title: 'Movement and collision'
minutes: 14
---

Your piece falls, and then it keeps falling: through the floor and out of the well. Nudge it sideways and it walks through the walls. Nothing in the game knows what "solid" means yet.

This lesson fixes that with **one question**. Once the game can answer it, the floor, the walls, the blocks already in the well, and later rotation, all work the same way.

## Moving is changing two numbers

You saw this in step 2: a piece's position is `row` and `col`, and they place its box.

| Move | Change |
| --- | --- |
| Left | `col - 1` |
| Right | `col + 1` |
| Down | `row + 1` |

Moving was never the hard part. The hard part is knowing when a move is **not allowed**.

## The one question

> Can the piece be **here**?

"Here" means a position: a piece with some `row` and `col`. The function that answers is usually called `collides`, and it answers the opposite way round: `true` means "no, something is in the way".

```js
collides(grid, piece); // true: the piece overlaps a wall, the floor or a block
```

A piece is four cells. The piece collides if **any one** of them is somewhere it can't be. There are only three things a cell can run into: a wall, the floor, or a block.

```viz-grid
{
  title: 'A small well, 6 cells wide. Grey is outside it: the walls and the floor.',
  size: 28,
  rows: ['#......#', '#......#', '#......#', '#......#', '#.LL..J#', '########'],
  steps: [
    { caption: 'A T piece in open space. All four of its cells are inside the well and empty. **No collision.**', rows: ['#......#', '#..T...#', '#.TTT..#', '#......#', '#.LL..J#', '########'] },
    { caption: 'One step too far left. One cell has a column of `-1`: it is **past the left wall**. Collision.', rows: ['#.T....#', 'TTT....#', '#......#', '#......#', '#.LL..J#', '########'], mark: [[1, 0]] },
    { caption: 'Too far right. One cell has a column of `6`, and the last column of this well is `5`. **Past the right wall.** Collision.', rows: ['#.....T#', '#....TTT', '#......#', '#......#', '#.LL..J#', '########'], mark: [[1, 7]] },
    { caption: 'Too far down. Three cells have a row of `5`, and the last row is `4`. **Below the floor.** Collision.', rows: ['#......#', '#......#', '#......#', '#......#', '#.LLT.J#', '###TTT##'], mark: [[5, 3], [5, 4], [5, 5]] },
    { caption: 'Inside the well, but two of its cells are **already filled**. Collision.', rows: ['#......#', '#......#', '#......#', '#..T...#', '#.TTT.J#', '########'], mark: [[4, 2], [4, 3]] },
    { caption: 'One row higher, the same piece fits. It only takes **one** bad cell to collide, and it takes **none** to fit.', rows: ['#......#', '#......#', '#..T...#', '#.TTT..#', '#.LL..J#', '########'] },
  ],
}
```

As a table, for one cell at `row`, `col`:

| What's wrong | The test |
| --- | --- |
| Past the left wall | `col < 0` |
| Past the right wall | `col >= COLS` |
| Below the floor | `row >= grid.length` |
| On a block | `grid[row][col]` is not `null` |

At first `grid.length` is 20. If we move the floor in a later game mode, the same check will keep working. Use the array itself as the source of truth.

You already have the list of cells: `pieceCells(piece)` from step 2. So `collides` is a loop over that list, asking those four things.

```quiz
Q: The well is 10 columns wide. A cell has `col: 10`. Is it inside the well?
- [ ] Yes, 10 is the last column
- [x] No, the last column is 9
- [ ] It depends on the row
> Columns are counted from 0, so ten columns are numbered 0 to 9. That's why the test is `col >= COLS` and not `col > COLS`.
```

## Check the cells, not the box

A piece's box is often bigger than the piece. The T's box has an empty bottom row.

```viz-grid
{
  title: 'A T piece resting on the floor',
  size: 26,
  boards: [
    { title: 'Its cells', rows: ['#......#', '#......#', '#..T...#', '#.TTT..#', '########'], note: 'all inside: fits' },
    { title: 'Its box', rows: ['#......#', '#......#', '#..T...#', '#.TTT..#', '########'], box: [2, 2, 3], note: 'the box pokes out' },
  ],
}
```

If you tested the box, this piece would stop one row above the floor and hover there. The empty parts of the box are allowed to be anywhere: inside a wall, under the floor, on top of a block. Only the `1`s count, and `pieceCells` already gives you only those.

Move the test piece along the floor. Make a prediction with the real rule, then turn on the faulty one.

```viz collision
{}
```

## Ask about the walls before you look in the grid

The order of the tests matters, because of what JavaScript does when you read outside an array:

```js
const row = [null, null, null];
row[5];        // undefined: no error, just "nothing there"
row[-1];       // undefined as well

const grid = [row, row];
grid[7];       // undefined
grid[7][0];    // TypeError: you can't read [0] of undefined. The game crashes.
```

So reading a cell that is outside the well either crashes or hands you `undefined`, and `undefined` is neither a colour nor `null`. Don't read it at all:

```compare
--- ✘ Grid first
if (grid[row][col] !== null) return true;
if (col < 0 || col >= COLS) return true;
// Below the floor, line 1 has already crashed.
--- ✔ Walls and floor first
if (col < 0 || col >= COLS || row >= grid.length) return true;
if (grid[row][col] !== null) return true;
// By line 2, the cell is known to be inside.
```

> [!NOTE] Above the top is open sky
> What about `row < 0`, above the well? There's no wall up there and nothing to hit, so a cell above the top is **not** a collision. That will matter when pieces rotate near the top. It's one more place you mustn't read the grid, though: `grid[-1]` is `undefined`.

## Try it, then keep it

Now the question has an answer, how do you use it to move? There are two ways to write a move, and one of them is a trap.

```compare
--- ✘ Move, then find out
piece.col -= 1;
if (collides(grid, piece)) {
  piece.col += 1; // undo. And if you forget?
}
--- ✔ Ask first
const moved = { ...piece, col: piece.col - 1 };
if (!collides(grid, moved)) {
  game.piece = moved;
}
```

The second one never puts the real piece anywhere it can't be. It builds a **candidate**: a copy of the piece in the place it wants to go. If the candidate fits, it becomes the piece. If it doesn't, you throw it away and nothing has changed.

`{ ...piece, col: piece.col - 1 }` is how you make that copy. The three dots mean "all the fields of `piece`", and anything you write after them replaces the field with the same name:

```js trace
const piece = { type: 'T', row: 4, col: 3 };
const moved = { ...piece, col: 2 };
console.log(piece.col, moved.col);
```

Replace the second line with `const moved = piece;`, then add `moved.col = 2;`. What happened to the original? Look for the object numbers you saw in the first grid experiment.

```viz-flow
{
  colWidth: 190,
  rowHeight: 96,
  nodes: [
    { id: 'ask', label: 'A move is asked for', sub: 'left, right or down', col: 0, row: 0, color: 'neutral' },
    { id: 'cand', label: 'Candidate', sub: 'a copy, one cell over', col: 1, row: 0, color: '#5aa9e6' },
    { id: 'test', label: 'collides?', sub: 'the one question', col: 2, row: 0, color: '#f2a65a' },
    { id: 'keep', label: 'Keep it', sub: 'the copy is the piece now', col: 3, row: 0, color: '#7bd389' },
    { id: 'drop', label: 'Throw it away', sub: 'nothing changed', col: 3, row: 1, color: '#f06c9b' },
  ],
  edges: [
    { from: 'ask', to: 'cand' },
    { from: 'cand', to: 'test' },
    { from: 'test', to: 'keep', label: 'no' },
    { from: 'test', to: 'drop', label: 'yes' },
  ],
  steps: [
    { focus: ['ask'], caption: 'Something asks for a move. It might be a key press, or it might be gravity.' },
    { focus: ['ask>cand', 'cand'], caption: 'Build a **candidate**: a copy of the piece where it wants to be. The real piece hasn\'t moved.' },
    { focus: ['cand>test', 'test'], caption: 'Ask the one question about the candidate.' },
    { focus: ['test>keep', 'keep'], caption: 'It fits, so the candidate becomes the piece. The move **worked**.' },
    { focus: ['test>drop', 'drop'], caption: 'It collides, so the candidate is dropped. The move **failed**, and the caller is told so.' },
  ],
}
```

Wrap that in one function, `tryMove`, that says whether it worked:

```js
tryMove(game, 0, -1); // one column left.  true if the piece moved
tryMove(game, 1, 0);  // one row down.     false if something was in the way
```

That `true` or `false` turns out to be useful. When a move **down** fails, the piece has landed. In the next step that's the moment it locks into the well.

```quiz
Q: A piece is against the left wall and the player presses left. With "ask first", what happens to the piece?
- [ ] It moves into the wall, then moves back
- [x] Nothing. The candidate collides, so it is thrown away
- [ ] It moves right instead
> The real piece is never touched. Only the copy was ever "in the wall", and the copy is gone.
```

## Gravity is just another move

In step 3, `update` moved the piece with `game.piece.row += 1`. That line is why it falls through the floor: it never asks.

Gravity doesn't need its own rules. It's a move like any other, one row down, and it goes through the same door:

```js
tryMove(game, 1, 0);
```

One thing to hold on to from step 3: a long frame can be worth several drops, and each drop is still **one row at a time**, each one asked about separately.

```viz-grid
{
  title: 'One long frame is worth 4 drops, and there is a block on the way down',
  size: 26,
  boards: [
    { title: 'Before the frame', rows: ['#.OO.#', '#.OO.#', '#....#', '#.SS.#', '#....#', '#....#', '######'], note: 'the pink block is in the way' },
    { title: '✘ Jump 4 rows, then ask', rows: ['#....#', '#....#', '#....#', '#.SS.#', '#.OO.#', '#.OO.#', '######'], note: 'lands below the block' },
    { title: '✔ 4 single steps', rows: ['#....#', '#.OO.#', '#.OO.#', '#.SS.#', '#....#', '#....#', '######'], note: 'stops on top of it' },
  ],
}
```

Jumping straight to the far end and checking only there is called **tunnelling**: the piece passes through something thin because nobody looked at the cells in between. Small steps, each one checked, can't tunnel.

## Keys

The browser tells you about the keyboard with a `keydown` event, and the event's `key` says which key it was:

| Key | `event.key` |
| --- | --- |
| Left arrow | `'ArrowLeft'` |
| Right arrow | `'ArrowRight'` |
| Down arrow | `'ArrowDown'` |
| Space | `' '` (a string holding one space) |

The names are exact, capital letters included. `'arrowleft'` matches nothing.

The key handler's job is small on purpose. It turns a key into a **request**, and the rules decide:

| Part | Knows about | Job |
| --- | --- | --- |
| The key handler | Key names | "The player wants to go left" |
| `tryMove` | The grid and the piece | "Can it? Then it does" |

The handler never touches `row` or `col` itself. That's the same split as the loop and `update` in step 3: the part that talks to the browser stays thin, and the rules stay in plain functions that you can call with any values you like.

```quiz
Q: Gravity, the left key and the right key all need to stop at a block. How many places in the code check for the block?
- [ ] Three, one for each kind of move
- [ ] Two: one for gravity and one for the keys
- [x] One: `collides`, which every move goes through
> Every move is a candidate handed to the same function. When you add rotation, it will go through `collides` too, and get the walls, the floor and the blocks for free.
```

> [!TIP] Holding a key down
> Hold an arrow key and the piece moves once, pauses, then repeats quickly. That's your operating system repeating the key, the same way it repeats a letter when you type. It will do for now. In a later step you'll replace it with timing you control.

Next you'll write `collides` and `tryMove`, send gravity through them, and map the arrow keys. Then you can steer a piece around the well and it stops where it should.
