---
title: "Try a landing on paper"
minutes: 8
---

The square is aimed at a two-cell gap. You want to know if it clears two lines. You also want to try it one column to the left. Both experiments have to start from the same board. If the first one fills in the real gap, you end up comparing two different turns.

## Work through a drop

Both bottom rows need exactly two more cells. The square lands at row 18. There is a useful instant when the landing position is known but the full rows have yet to disappear.

```viz-grid
{ title: 'The last four rows', size: 21, steps: [
  { rows: ['....OO....','....OO....','####..####','####..####'], caption: 'The starting pose is legal. Measure how far the square can travel straight down.' },
  { rows: ['..........','..........','####OO####','####OO####'], caption: 'Write the four occupied cells into the scratch grid. Two rows are full.' },
  { rows: ['..........','..........','..........','..........'], caption: 'After the rows clear, the candidate has an empty board, a two-line reward, and a remembered lock position.' }
] }
```

The engine already supplies `collides`, `dropDistance`, `lockPiece` and `clearRows`. The last two change the grid passed to them. That makes them useful for real gameplay and gives your simulation a clear copying boundary.

## Copy as deep as the next write

Try the following thought experiment. You make `const copy = grid.slice()` and set `copy[19][0]` to a color. Which object did you change? Both outer arrays still point to the same row 19. Copying each row gives the simulation private cells. The stored color strings can be shared.

Build the landed piece with a fresh object too. Its shape matrix can be shared because dropping changes only its row. Return that piece even if the cells it occupied disappear in a clear. The next drill will use the resulting board to score the landing.

### A write can outlive its row

A shallow copy can fool a quick visual check. In this example the trial fills its last row and immediately removes it. Predict the two cells left in the **original** bottom row.

```js trace
const board = [
  [null, null],
  ['S', null],
];
const trial = board.slice();
trial[1][1] = 'J';
trial.splice(1, 1);
console.log(board[1]);
```

Watch the array numbers in **Step through**. The two boards have different numbers, yet their bottom rows share one. Removing the last row from the trial changes the outer array. The earlier write has already reached the shared row.

Try changing just the copy line to `const trial = board.map(row => row.slice());`. A useful debugging habit is to stop **one operation before** the board no longer looks wrong. What has changed by that point?

```quiz
Q: Why would starting each experiment with just a fresh outer array corrupt later candidates?
- [ ] A new outer array loses its row count
- [ ] Strings change color when copied
- [x] Locking writes into row arrays still shared with the original grid
> A new outer array protects operations such as splicing rows. Each row also needs its own array before you change its cells.
```

### Catch the write before it disappears

Step through a bad copy first. After the trial removes two rows, inspect the **original** grid. Now change only how the arrays are copied. The exact same two writes should be safe.

```viz scratch
{}
```

The drill's two wells let you keep an eye on that boundary. The left well should keep its original gap as you move the same square across several possible drops.
