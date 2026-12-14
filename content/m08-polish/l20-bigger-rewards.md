---
title: 'Bigger rewards'
minutes: 9
---

Your score already says "clear more at once" and "keep a streak going". Two more rewards are common in games like this, and both are for play that's hard to pull off. They're also a good last exercise, because each is a tiny piece of memory or a tiny question, slotted into code you know well.

## Hard clears

Some clears are simply harder than others. Call a clear **difficult** if it's one of these:

| A difficult clear | Why it's hard |
| --- | --- |
| Four rows with one piece | It takes a tall, clean stack and a long piece at the right time |
| Any spin that clears at least one row | It takes a shaped gap, and a turn at the last moment |

Everything else, one, two or three rows cleared the ordinary way, is an **easy** clear. That's a yes-or-no question about two things you have in your hand at the end of a landing: how many rows went, and whether it was a spin.

```js
isDifficult(cleared, spin); // true or false
```

```quiz
Q: A spin locks into a tight gap and clears **no** rows. Is it a difficult clear?
- [ ] Yes: every spin is difficult
- [x] No: it isn't a clear at all
- [ ] Only for the T piece
> The word is "clear". A spin with no rows still earns its small spin bonus from step 15, and for the rule in this lesson it counts as nothing happening.
```

## Back-to-back

One difficult clear is good. Two **in a row**, with no easy clear between them, shows the player is doing it on purpose. The reward: the second one, and every one after it in the chain, is worth half as much again.

"In a row" needs a memory, and it's one yes-or-no: **was the last clear a difficult one?**

| This landing | `backToBack` going in | Points | `backToBack` after |
| --- | --- | --- | --- |
| Four rows | `false` | Normal | `true` |
| Four rows | `true` | × 1.5 | `true` |
| Nothing cleared | `true` | (none) | `true`: unchanged |
| A spin, two rows | `true` | × 1.5 | `true` |
| One row, no spin | `true` | Normal | `false`: the chain is broken |
| Four rows | `false` | Normal | `true` |

Look closely at the third row. A piece that clears **nothing** doesn't break the chain. Only an easy clear does. That's different from the combo, which a single empty landing resets, and the difference is deliberate:

| Streak | Is about | Broken by |
| --- | --- | --- |
| Combo | Clearing with every piece | Any landing that clears nothing |
| Back-to-back | Never settling for an easy clear | An easy clear |

A player building towards their next four-row clear has to place many pieces that clear nothing. Punishing that would punish exactly the play the bonus is meant to reward.

As with the combo, the order inside one landing matters: **use** the memory to work out the points, **then** update it.

```quiz
Q: The last clear was four rows. Since then the player has landed six pieces that cleared nothing, and now clears four rows again. Does the back-to-back bonus apply?
- [x] Yes: no easy clear came between the two
- [ ] No: six empty landings broke the chain
- [ ] Only if the combo is still running
> Landings that clear nothing leave the memory alone. The last **clear** was a difficult one, so this one is back-to-back. The combo is a separate count, and it was reset long ago.
```

## One sum, multiplied once

Until now, `landPiece` has added to `game.score` in two places: once for the clear, once for the spin. A bonus that multiplies "this landing's points" needs those points to exist as **one number** first.

So the scoring changes shape a little. Add everything up in a local variable, apply the bonus to it, and add it to the score once:

```js
let points = 0;
// + the clear and its combo
// + the spin bonus
// × 1.5 if this is back-to-back
// + the perfect clear bonus
game.score += points * game.level;
```

With today's point tables, multiplying by 1.5 always lands on a whole number. Change one value in a table and it might not, so the result is passed through `Math.round`: a score should never end in a half.

This is a small example of something that happens to all growing code. Two separate additions were fine while they were independent. The moment a rule needs to talk about their **total**, the total has to become a thing with a name.

## The perfect clear

The rarest thing in the game: a clear that leaves the well **completely empty**. Not one block left anywhere.

It's a question about the grid, asked **after** the rows have been removed:

```js
isEmptyGrid(grid); // true if every cell of every row is null
```

You've asked "is this true of every cell in a row?" with `every`. A grid is an array of rows, so the question nests: every row has every cell empty.

```js
grid.every((row) => row.every((cell) => /* empty? */));
```

It earns a flat bonus, and a large one: 2000 points, before the level multiplies it. It isn't affected by back-to-back. It's its own thing.

```quiz
Q: When, during a landing, should the game ask whether the well is empty?
- [ ] Before the piece is locked
- [ ] After the lock, before the rows are removed
- [x] After the rows are removed
> Before the lock the piece isn't in the grid yet. Before the removal, the full rows are still there, so the well is never empty. Only once they're gone does "empty" mean "this clear took everything".
```

Try three landings below. Clear four rows, land a piece without clearing, then spin for a double. Predict the score of the double before pressing it. Now use **Undo** twice and leave out the empty landing. Look for the part of the sum that changes.

```viz chains
```

Here the level stays at one. We want the difference to come just from how you played.

If your perfect-clear bonus rarely appears, try a quick diagnostic on a tiny board. `flat()` makes a single list from the rows. The filter shows what survived.

```js trace
const grid = [
  [null, null],
  [null, 'T'],
];
console.log(grid.flat().filter(cell => cell !== null));
```

Change the last T to `null`. Now imagine asking both questions one frame too early, before the full rows have left.

## Where it all goes

All of it belongs in the second half of the landing, the function you split off in the last step, right where the clear is scored:

| Order | Step |
| --- | --- |
| 1 | Clear the rows and count them |
| 2 | Add up the points for the clear, the combo and the spin |
| 3 | If rows were cleared: decide "difficult", apply back-to-back, update the memory |
| 4 | If rows were cleared and the well is empty: add the perfect clear bonus |
| 5 | Multiply by the level, and add to the score |

Your game now handles like the games it was modelled on, turns fairly, shows its best moments, and pays the most for the hardest play. Two steps of polish are left after this one: a short pause between pieces, and a best score that lasts.

Next: the drill for this step.
