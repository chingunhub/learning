---
title: "What survives a clear?"
minutes: 9
---

Press Space to finish a line. Press Left straight away.

In the last build of Blockfall, the row lights up beautifully. The next piece ignores Left. The game is still in `clearing`. After the flash it waits again in `entering`. We taught it to buffer a turn and a hold, but we made the player wait for the picture.

Let's keep the picture and give the player that time back.

## Where you come in

This course picks up at the end of [Juice](/learn/m09/l27-sound). You can start here directly. There's a small working copy of the finished rules in `engine/`. Your own work goes in `src/`. Each drill builds on the one before it. If pieces and arrays still feel unfamiliar, start with [the well](/learn/m01/l1-the-grid).

You'll make one playable build. Along the way you'll learn how to reproduce the exact landing you want, slow the picture down and listen to the differences between two runs.

## Two views of one instant

Say the last piece fills rows 1 and 3 of this little well.

```viz-grid
{
  title: 'Look at the orange block in column zero',
  size: 32,
  labels: 'index',
  boards: [
    { title: 'After locking', rows: ['I...', 'TTJJ', '.O..', 'LLSS'], note: 'rows 1 and 3 full' },
    { title: 'After clearing', rows: ['....', '....', 'I...', '.O..'], note: 'the game now' },
    { title: 'Saved cells', rows: ['....', 'TTJJ', '....', 'LLSS'], note: 'the picture to fade' },
  ],
}
```

The orange cell has moved down two rows. The green one has moved down one. If you wait until the clear is over to read row 3, you'll make the green cell explode. It's still in play.

The right moment to save the picture is **after the piece joins the grid and before the full rows leave**. That's exactly when Blockfall puts the row numbers in `game.clearing.rows`.

Watch the same two rows on both sides. Change what the snapshot stores, then remove the rows. Which picture can you still draw?

```viz photo
{}
```

## How much should a picture remember?

The rules know which piece is next, how much time is left on the lock clock and what the player is holding. A flying fleck of colour needs none of that. It needs a start position and a colour.

```js trace
const grid = [['L', null], ['S', 'S']];
const cell = { row: 1, col: 0, color: grid[1][0] };
grid[1][0] = null;
// cell.color still holds the colour string we read.
console.log(cell.color, grid[1][0]);
```

Reading the colour now works because it's a string. Saving the row array itself would leave you sharing a mutable object with the game. You saw that distinction in the first lesson when one write lit up three rows.

```quiz
Q: You kept only the row numbers. After the removal you read the cells at those numbers. What will you see?
- [ ] The old pixels, until the next draw
- [x] Whatever rows now occupy those positions
- [ ] Always empty rows
> A number tells you where to look. It says nothing about what was there before the splice.
```

## Walk the list you were given

For each row number in the list, visit its cells from left to right. You already know the rows are full. No second search for full rows is needed. A single clear in the real well gives you ten little records. A four-line clear gives you forty.

In the drill, try **Four** and **Drop**. Look at the small strip beside the well. It's an inventory of what you saved. The next drill will put those colours back in their old places for just a fraction of a second.
