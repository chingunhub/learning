---
title: 'Rotation'
minutes: 13
---

You can slide a piece and drop it, and you still can't do the one thing the game is really about: **turn** it. Half the holes in a stack only fit a piece that's standing on its end.

Rotation looks like the hardest part of the game. It turns out to be a small piece of grid maths, and after that it's a move like any other.

## Turning doesn't move the piece

Think back to step 2. A piece is a **box** (its matrix) and a **position** (`row`, `col`) that says where the box's corner sits.

Rotating changes what's inside the box. The box itself stays exactly where it is.

```viz-grid
{
  title: 'A T piece turning clockwise. The dashed box never moves.',
  labels: 'index',
  size: 30,
  rows: ['.......', '.......', '.......', '.......', '.......'],
  box: [1, 2, 3],
  steps: [
    { caption: 'The T as it starts: `row: 1, col: 2`. Its blocks point **up**.', rows: ['.......', '...T...', '..TTT..', '.......', '.......'] },
    { caption: 'One quarter turn clockwise. Still `row: 1, col: 2`. The blocks point **right**.', rows: ['.......', '...T...', '...TT..', '...T...', '.......'] },
    { caption: 'Another quarter turn. The blocks point **down**, and the flat side is now in the middle row of the box.', rows: ['.......', '.......', '..TTT..', '...T...', '.......'] },
    { caption: 'A third. The blocks point **left**.', rows: ['.......', '...T...', '..TT...', '...T...', '.......'] },
    { caption: 'A fourth turn brings it back to the start. Four quarter turns make a full circle.', rows: ['.......', '...T...', '..TTT..', '.......', '.......'] },
  ],
}
```

So rotating a piece means: **make a new matrix, and leave `row` and `col` alone**.

This is also why every box is a square. A square turned a quarter is the same square, so the turned shape always fits back into the box it came from.

```viz-grid
{
  title: 'The box decides how a piece turns',
  size: 22,
  boards: [
    { title: 'I, lying', rows: ['....', 'IIII', '....', '....'], box: [0, 0, 4] },
    { title: 'I, turned', rows: ['..I.', '..I.', '..I.', '..I.'], box: [0, 0, 4], note: 'third column' },
    { title: 'O', rows: ['OO', 'OO'], box: [0, 0, 2] },
    { title: 'O, turned', rows: ['OO', 'OO'], box: [0, 0, 2], note: 'no change' },
  ],
}
```

The O fills its 2×2 box, so turning it changes nothing. The long piece turns inside a 4×4 box, which is why it was drawn in the second row and not the first: it turns around the middle of its box.

## Where does each cell go?

Here is a 3×3 matrix with a different number in every cell, and the same matrix turned a quarter **clockwise**:

```
before        after

1 2 3         7 4 1
4 5 6    →    8 5 2
7 8 9         9 6 3
```

Read the first **row** of "after": `7 4 1`. Now find those numbers in "before". They are the first **column**, read from the **bottom up**.

The second row of "after" is `8 5 2`: the second column of "before", bottom up. The third is the third. That's the whole rule:

> **Clockwise:** row `r` of the new matrix is column `r` of the old one, read from the bottom up.

To turn that sentence into indexes, follow one cell. Take the `7`, which ends up at `after[0][0]`:

| Position | Row | Column |
| --- | --- | --- |
| Where it lands in **after** | `r = 0` | `c = 0` |
| Where it came from in **before** | `2`, the last row | `0` |

And the `4`, which lands one step to the right, at `after[0][1]`, came from `before[1][0]`: one row **higher**, in the same column. Moving right along a row of "after" walks **up** a column of "before".

For a matrix `n` cells wide, the last index is `n - 1`. Walking up from the last row is `n - 1 - c`. So:

```js
after[r][c] = before[n - 1 - c][r];
```

Check it with the `1`. It lands at `after[0][2]`, so it should come from `before[3 - 1 - 2][0]`, which is `before[0][0]`. That's where the `1` is.

```quiz
Q: In a 3×3 matrix turned clockwise, which cell of the old matrix ends up in the **middle** of the new one, at `after[1][1]`?
- [x] `before[1][1]`: the middle stays in the middle
- [ ] `before[0][1]`
- [ ] `before[2][0]`
> Put `r = 1`, `c = 1` and `n = 3` into the rule: `before[3 - 1 - 1][1]` is `before[1][1]`. The centre of a 3×3 box is what everything else turns around.
```

## The other way

Counter-clockwise is the same idea, read from the other side:

```
before        after

1 2 3         3 6 9
4 5 6    →    2 5 8
7 8 9         1 4 7
```

The first row of "after" is `3 6 9`: the **last** column of "before", read from the **top down**.

> **Counter-clockwise:** row `r` of the new matrix is a column of the old one, starting from the last column, read from the top down.

You'll work out the indexes for this one yourself in the drill. Use the same method: pick a number, write down where it lands and where it came from, and look for the pattern.

```quiz
Q: You have a working clockwise turn, and no counter-clockwise turn yet. Could you still turn a piece counter-clockwise?
- [ ] No, it needs its own rule
- [x] Yes: three clockwise turns end up in the same place
- [ ] Yes: turn it clockwise and then flip it upside down
> Four quarter turns make a full circle, so three one way equal one the other way. It's a fine way to check your counter-clockwise function: the two answers must match.
```

Try the top-left block of the J. Track it across a turn, then swap to the long piece and try the same index.

```viz rotate
{}
```

Try one edge on its own. The first column is about to become a row. Which letter should lead it after a clockwise turn?

```js trace
const before = [
  ['a', 'b', 'c'],
  ['d', 'e', 'f'],
  ['g', 'h', 'i'],
];
const edge = [];
for (let r = 2; r >= 0; r--) {
  edge.push(before[r][0]);
}
console.log(edge);
```

The letter `g` started at the bottom left. It travels to the top left. Change the column index to 2. Which row of the turned matrix have you just assembled?

## Always a new matrix

There's a trap here, and it comes from something you wrote in step 2. Look at how a piece gets its shape:

```js
const shape = SHAPES[type]; // not a copy: the very same array
```

Every T piece in the game points at the **one** matrix stored in `SHAPES.T`. If you rotated by changing that matrix in place, you would be turning the master copy. Every T that came afterwards would start out sideways.

```compare
--- ✘ Change it in place
// Swap cells around inside
// piece.shape itself.
// SHAPES.T is now turned too,
// for the rest of the game.
--- ✔ Build a new one
// Make an empty array, fill it
// by reading from the old matrix,
// and return it.
// The old matrix is untouched.
```

So a rotate function takes a matrix and **returns a new one**. It never writes into the matrix it was given. That goes for the rows too: each row of the new matrix is a new array.

## Rotation is a move

You already know how a move works, from step 4: build a **candidate**, ask `collides`, and keep it only if it fits. A turn goes through exactly the same door. The only difference is which field of the candidate is new:

| Move | The candidate has a new… |
| --- | --- |
| Left, right, down | `row` or `col` |
| A turn | `shape` |

```js
const turned = { ...game.piece, shape: rotateRight(game.piece.shape) };
// Then the same question as always: does it collide?
```

`collides` doesn't care how the candidate was made. It asks `pieceCells` for the cells, and `pieceCells` reads whatever matrix the piece holds. The walls, the floor and the stack all work for turned pieces without a single new line.

## When a turn is refused

Sometimes the turned piece doesn't fit, and the answer is simply no:

```viz-grid
{
  title: 'A T lying on the floor is asked to turn clockwise',
  size: 26,
  boards: [
    { title: 'Before', rows: ['#......#', '#......#', '#..T...#', '#.TTT..#', '########'], box: [2, 2, 3], note: 'the box pokes out, which is fine' },
    { title: 'The candidate', rows: ['#......#', '#......#', '#..T...#', '#..TT..#', '###T####'], box: [2, 2, 3], mark: [[4, 3]], note: 'one block is in the floor' },
  ],
}
```

The candidate collides, so it's thrown away and the piece stays as it was. For this drill, that's the right behaviour.

It doesn't feel good, though. The player can see there's room one row higher. Fixing that is the next step, and it has a name: **kicks**.

```quiz
Q: A turn is refused because the turned piece would overlap a wall. What has changed in the game afterwards?
- [x] Nothing. The candidate was a separate object with a separate matrix
- [ ] The piece's matrix is turned, and its position is not
- [ ] `SHAPES` has the turned matrix in it
> The rotate function built a new matrix, and the candidate was a copy of the piece. Throwing both away leaves the piece, its matrix and `SHAPES` exactly as they were.
```

Next you'll write the two rotate functions, add `tryRotate`, and put turning on the keyboard.
