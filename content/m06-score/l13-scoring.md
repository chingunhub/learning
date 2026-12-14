---
title: 'Scoring'
minutes: 10
---

Your game counts lines, and that's all it says about how well someone played. Two players who each cleared forty lines look the same, even if one of them cleared four rows at a time and the other scraped by one row at a time.

A score fixes that. It's also the main way a game tells the player **what it wants them to do**.

## A score is a set of rewards

Every rule in a scoring system pushes play in some direction. Before writing any code, decide what you want to reward:

| What the player does | Why reward it | Rule |
| --- | --- | --- |
| Clears several rows with one piece | It means building high and waiting: a risk | More rows at once pay more than the same rows one by one |
| Clears with piece after piece | It takes planning several pieces ahead | A **combo** bonus that grows with the streak |
| Hard-drops | It's fast, and gives up the chance to adjust | A few points per row dropped |

None of these numbers is "correct". They're a design, like your kick table. Change them and people will play your game differently.

## A table beats a pile of `if`s

Here are the points for clearing rows with one piece:

| Rows cleared | 0 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- | --- |
| Points | 0 | 100 | 250 | 450 | 700 |

Four single rows are worth 400. Four at once are worth 700. That gap is the whole reason to stack high.

You could write this as code:

```compare
--- ✘ Rules as code
if (cleared === 1) points = 100;
else if (cleared === 2) points = 250;
else if (cleared === 3) points = 450;
else if (cleared === 4) points = 700;
// To retune it, you edit logic.
--- ✔ Rules as data
const LINE_POINTS = [0, 100, 250, 450, 700];

points = LINE_POINTS[cleared];
// To retune it, you edit a list.
```

The trick is that the number of rows is used as the **index**. `LINE_POINTS[2]` is the third item, `250`, the points for two rows. Putting `0` at index `0` means "no rows" needs no special case.

You've seen this move before: the shapes, the colours and the kick table are all rules written as data. When something is a list of cases with a value for each, it usually wants to be a table.

```quiz
Q: With `LINE_POINTS = [0, 100, 250, 450, 700]`, a player clears 2 rows, and then with the next piece 2 more. Another player clears 4 rows with one piece. Who has more points from line clears?
- [ ] The first: 500 against 450
- [x] The second: 700 against 500
- [ ] They're level: four rows each
> Two doubles are `250 + 250 = 500`. One clear of four is `LINE_POINTS[4]`, which is 700. Same rows, different risk, different reward.
```

Try the table with three landings. Predict the total, then change `[2, 0, 2]` to `[0, 4, 0]`. The same number of rows leaves the well. Why is the reward different?

```js trace
const points = [0, 100, 250, 450, 700];
const clears = [2, 0, 2];
let score = 0;
for (const n of clears) {
  score += points[n];
}
console.log(score);
```

## Combos need a memory

A combo is a streak: landing after landing, each one clearing at least one row. To know whether this landing continues a streak, the game has to remember something from the **last** one.

One number does it. `game.combo` is how many landings in a row have cleared, **before** this one:

| Landing | Cleared rows? | `combo` going in | Combo bonus | `combo` after |
| --- | --- | --- | --- | --- |
| 1st | Yes | 0 | `50 × 0 = 0` | 1 |
| 2nd | Yes | 1 | `50 × 1 = 50` | 2 |
| 3rd | Yes | 2 | `50 × 2 = 100` | 3 |
| 4th | No | 3 | none | 0 |
| 5th | Yes | 0 | `50 × 0 = 0` | 1 |

Two things to notice. The first clear of a streak earns no bonus, because one clear isn't a streak yet. And a single landing that clears nothing sends the counter straight back to `0`.

The order inside one landing matters: **use** the counter to work out the bonus, and only **then** add one to it. Do it the other way round and every bonus is one step too big.

```quiz
Q: The combo counter is at 2. A piece lands and clears nothing. The next piece lands and clears one row. What combo bonus does that second piece earn?
- [ ] `50 × 3`
- [ ] `50 × 2`
- [x] `50 × 0`: the streak was broken
> The landing that cleared nothing set the counter to 0. The next clear starts a new streak, and the first clear of a streak earns no bonus.
```

Before changing a line of code, compare several ways to clear four rows. Grey accounts for the rows, purple for the streak. Select a run to inspect each bonus.

```viz prices
{}
```

## A function that only does the sums

Split the job the usual way. One small function knows the arithmetic and nothing else:

```js
clearScore(cleared, combo); // points for this landing's clear
```

| It's given | It returns |
| --- | --- |
| Rows cleared by this piece, and the combo counter going in | Line points plus combo bonus |
| `0` rows | `0`, whatever the combo |

It doesn't look at the game, and it doesn't change anything. You could call it a hundred times with different numbers to see how your scoring behaves, which is exactly what you'd want when tuning it.

The game's side is then short. In the place where a landing already counts its lines:

1. Clear the rows, and keep the count.
2. If the count is above zero: add `clearScore` to the score, then add one to the combo.
3. If not: the combo goes back to zero.

## Points belong where the event happens

Where should the hard drop's points be added? In `hardDrop`, at the moment it knows how far the piece fell. Where do line points go? In `landPiece`, at the moment it knows how many rows went.

That's the rule of thumb: **add points at the place that already knows what happened**. Don't try to work it out afterwards by comparing the game before and after. The function that did the thing has the facts in its hands.

```quiz
Q: A hard drop is worth 2 points per row. Where is the easiest place to add them?
- [ ] In `update`, by watching for the piece's row to jump
- [x] In `hardDrop`, which already has the drop distance
- [ ] In `handleKey`, when the space bar is pressed
> `hardDrop` asks for the drop distance to move the piece. The same number, times 2, is the score. `handleKey` only knows a key went down, and `update` would have to guess.
```

Next you'll write `clearScore`, give your game a score and a combo counter, and pay out for hard drops. The preview shows the score, and says what each award was for.
