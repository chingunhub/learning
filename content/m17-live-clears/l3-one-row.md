---
title: "A second chance at the ceiling"
minutes: 8
---

Put a block at row 1, column 4. Spawn a T. Its foot hits the stack. The old game ends.

Move the box up one row. The top of the T is now above the visible well, but the three blocks across its middle are in row 0, free to move. You can slide it away from the peak.

```viz-grid
{
  title: 'A cross-section at the ceiling',
  size: 30,
  boards: [
    {title:'Normal', rows:['...T...', '..TTT..','...#...','..###..'],mark:[[1,3]],note:'one overlap in row 1'},
    {title:'One higher', rows:['..TTT..', '...#...','...#...','..###..'],note:'top cell out of view'},
    {title:'A way out', rows:['TTT....', '...#...','...#...','..###..'],note:'slide before the lock'},
  ],
}
```

## A local rule you can explain

There are several ways to end a falling-block game. We'll use this one in the studio. First try the normal spawn. On a blocked spawn, allow **one** extra test exactly one row higher. Keep it only if it's legal and at least one cell is visible. Otherwise leave the game over.

A loop that climbs until the piece fits will climb clear of almost anything. Remember that `collides` treats negative rows as open sky. Letting an invisible piece lock there would make some blocks vanish.

This rule gives you a chance to move. It promises neither a safe destination nor a winning move. A taller hidden buffer would need its own storage and rules about blocks that lock there.

Count the overlaps in red. Try to rescue each of these three spawns. Can you make a legal piece move up by mistake?

```viz lift
{}
```

## Test a copy, then commit

A position is a proposal. Don't change the real piece while the answer is still uncertain.

```js trace
const game = { piece: { row: 0, col: 3 } };
const before = game.piece;
const candidate = { ...game.piece, row: game.piece.row - 1 };
const fits = false;
if (fits) game.piece = candidate;
console.log(before.row, game.piece.row);
```

For this dry run `fits` stands in for all your checks. Toggle it and follow the object numbers. At which exact step is anyone looking at `game.piece` allowed to see the new row?

The shape is shared, which is fine. You're changing a number on the outer object. The matrix stays untouched. Ask `collides(grid, candidate)` about the four cells. `pieceCells(candidate)` gives their absolute positions, including any above the top.

```quiz
Q: A failed trial moved the real piece to row −1. The game still ended. What could the learner notice?
- [x] The final picture and replay now show the failed trial instead of the original blocked spawn
- [ ] An extra line must clear
- [ ] Nothing, since ending a game deletes the piece
> Even a rejected move matters if the final state will be drawn or compared. Commit only a successful candidate.
```

## What made that clear feel close?

A clear that brings you back from the top deserves a different reaction from a clear on an empty floor. You need one observation **before** locking. Is there already a block in the top three rows? Save that boolean now. After the clear, the same question may give the opposite answer.

Try **Clutch** in the stage. The long piece is already beside a high stack. Clear the rows and check which observation survives.
