---
title: 'Spins'
minutes: 11
---

There are places in a stack that no piece can fall into and no piece can slide into: a notch tucked under an overhang. The only way in is to bring a piece alongside and **turn** it at the last moment, so that it swings into the gap.

That's a **spin**. You've been able to do them since step 8, when your kick tables learned to send a piece down into a gap. It's the hardest thing to do in the game, so it's worth the most points. This lesson is about how a game can tell that one just happened.

## What a spin looks like

```viz-grid
{
  title: 'A T piece swings in under an overhang',
  labels: 'index',
  size: 28,
  rows: ['........', '........', '........', '.....SS.', 'JJJ...LL', 'JJJJ.LLL'],
  steps: [
    { caption: 'The gap is T-shaped: three cells in row 4, and one below them in row 5. A block at row 3, column 5 hangs over it.', rows: ['........', '........', '........', '.....SS.', 'JJJ...LL', 'JJJJ.LLL'], mark: [[4, 3], [4, 4], [4, 5], [5, 4]] },
    { caption: 'A T dropped pointing down can\'t get in: its right arm lands on the overhang, two rows too high.', rows: ['........', '........', '...TTT..', '....TSS.', 'JJJ...LL', 'JJJJ.LLL'] },
    { caption: 'So the player turns the T to point **left**, and lets it sink down the open column.', rows: ['........', '........', '........', '....TSS.', 'JJJTT.LL', 'JJJJTLLL'] },
    { caption: 'One more turn, and it points **down**. Its right arm swings in under the overhang. Every cell of the gap is filled.', rows: ['........', '........', '........', '.....SS.', 'JJJTTTLL', 'JJJJTLLL'], mark: [[4, 5]] },
    { caption: 'Two rows are complete, and the piece got there by turning. That\'s a spin.', rows: ['........', '........', '........', '.....SS.', 'JJJTTTLL', 'JJJJTLLL'] },
  ],
}
```

## Two questions make a spin

The game can't watch the player's hands. It needs a rule it can check with what it knows. Yours has two parts, and **both** must be true at the moment the piece locks:

| Question | Why it's asked |
| --- | --- |
| Was a **turn** the last thing that moved this piece? | A piece that was turned and then slid or dropped into place didn't spin in |
| Is the piece **wedged**: unable to move left, right or up? | A turn in open space isn't special. The piece has to end up somewhere tight |

Neither is enough alone. A piece dropped into a snug hole is wedged, and nothing was turned. A piece turned in mid-air was turned, and it isn't wedged.

```quiz
Q: A player turns a T, then presses left to slide it under an overhang, where it fits snugly and locks. Is it a spin by this rule?
- [ ] Yes: it was turned, and it's wedged
- [x] No: the last thing that moved it was a slide, not a turn
- [ ] Yes: any piece under an overhang counts
> The first question is about the **last** successful action. The turn happened, and then a move happened after it. The piece slid in; it didn't spin in.
```

## Remembering the last action

The first question needs a memory, and one yes-or-no is enough: `game.lastTurn`.

| When | `game.lastTurn` becomes |
| --- | --- |
| A turn works | `true` |
| A move works: left, right, down, by the player or by gravity | `false` |
| A turn or a move is refused | No change: nothing happened |
| A new piece comes into play | `false` |

You already have the two places where this goes. `tryRotate` and `tryMove` each have a line where they know the action worked: it's where you restart the lock wait.

Gravity counts as a move, and that's right. If the piece **fell** after being turned, it still had room below it, so the turn didn't put it anywhere tight.

> [!WARNING] A move of nothing isn't a move
> Look at your `hardDrop`. If it always calls `tryMove` with the drop distance, then for a piece that's already resting it asks for a move of **zero** rows. That "works", and it would wipe out the memory of a turn at exactly the moment a spin is about to be scored. A hard drop should only move the piece when there's somewhere to move it.

## Wedged: three questions you can already ask

"Can't move left, right or up" is `collides`, three times, each with a candidate one cell over:

```js
collides(grid, { ...piece, col: piece.col - 1 }) // can't go left?
```

The piece is wedged only if **all three** candidates collide. In JavaScript, `a && b && c` is true only when every part is.

"Up" is the interesting one. A piece sitting in an ordinary hole can always be lifted straight out. It's the overhang that stops a spun piece from going up, and that's exactly what makes the spot special.

```viz-grid
{
  title: 'Is this T wedged?',
  size: 24,
  boards: [
    { title: 'Under an overhang', rows: ['......', '....S.', 'JJTTTL', 'JJJTLL'], mark: [[1, 4]], note: 'left, right, up: all blocked' },
    { title: 'In an open notch', rows: ['......', '......', 'JJTTTL', 'JJJTLL'], note: 'it can go up: not wedged' },
  ],
}
```

Imagine you paused just before locking. Probe the three moves, then change the history while keeping the pose fixed. These are inputs to the check. You can try them without having to play the route yourself.

```viz wedge
{}
```

How many questions do we actually ask? JavaScript can decide the result of `&&` as soon as one answer is false. Guess the last direction printed here.

```js trace
const blocked = { left: true, right: false, up: true };
function check(direction) {
  console.log(direction);
  return blocked[direction];
}
const stuck = check('left') && check('right') && check('up');
```

Make the right side solid and try again. Notice when JavaScript finally has to ask about the ceiling.

## Ask before you lock

There's a trap in the order of things. `landPiece` starts by locking the piece into the grid. If you ask "is it wedged?" **after** that, the answer is always yes: the piece's own cells are now blocks, and any candidate one cell over runs straight into them.

```compare
--- ✘ Lock, then ask
lockPiece(game.grid, game.piece);
const spin = /* wedged? */;
// Always true: the candidate
// collides with the piece's
// own blocks.
--- ✔ Ask, then lock
const spin = /* turned, and wedged? */;
lockPiece(game.grid, game.piece);
// The grid still holds only
// the stack. The answer is real.
```

So the spin is decided as the very first thing in `landPiece`, and kept in a variable. The points are added later, once the rows have been cleared and counted, because a spin's bonus depends on how many rows it cleared.

```quiz
Q: Why can't the spin bonus be added at the top of `landPiece`, where the spin is detected?
- [ ] Because the score can only change once per landing
- [x] Because the bonus depends on the rows cleared, and they haven't been cleared yet
- [ ] Because the piece isn't locked yet
> Detecting needs the grid **before** the lock. Paying needs the count **after** the clear. So the answer is worked out early, remembered, and used late.
```

## What a spin pays

A spin earns a bonus **on top of** the ordinary line points, from a table of its own, indexed by rows cleared just like `LINE_POINTS`:

| Rows cleared by the spin | 0 | 1 | 2 | 3 |
| --- | --- | --- | --- | --- |
| Bonus | 100 | 400 | 700 | 1000 |

A spin that clears nothing still earns a little: getting the piece in there was the hard part. And a spin that clears two rows earns far more than four rows cleared the ordinary way. That's deliberate. It tells the player the game notices skill.

```quiz
Q: A spin clears 2 rows, as the first clear of a streak. With `LINE_POINTS[2]` at 250 and the spin bonus for 2 rows at 700, what does the landing score?
- [ ] 700: the spin bonus replaces the line points
- [x] 950: line points plus the spin bonus
- [ ] 250: the bonus is only paid when no rows are cleared
> The bonus is extra. The landing earns what any 2-row clear earns, and the spin's own bonus on top.
```

Next you'll write the wedged check, remember the last action, and score spins. The preview has a button that builds the slot from the picture above, with a T ready to spin into it.

```checkpoint
Q: Clear two rows, then one, then none, then four. What's the combo bonus on that final landing at level one?
L: m06/l13-scoring
- [x] Zero
- [ ] 50
- [ ] 150
> The quiet placement ended the streak. Four rows are one fresh scoring landing.
---
Q: The last successful action was a turn. You push against a wall, fail, and the piece locks. Is the turn still eligible for the spin check?
L: m06/l14-spins
- [x] Yes, the blocked push changed nothing
- [ ] No, pressing any key clears the flag
- [ ] Only if a row vanished on the previous turn
> The flag tracks successful movement. The game must still check whether the piece is wedged.
---
Q: Why does testing for a spin **after** copying the piece into the grid produce false positives?
L: m06/l14-spins
- [x] The piece can collide with its own newly written blocks
- [ ] The score table has no entry for zero
- [ ] The next queue has already been shuffled
> Ask the movement questions on the original grid, while it only contains the obstacles the piece really faced.
```
