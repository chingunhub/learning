---
title: 'Drill: keep score'
kind: forge
workspace: blockfall
env: node
summary: Write the sums for a line clear, give the game a score and a combo counter, and pay out for hard drops.
focus: ['src/score.js', 'src/game.js']
parts:
  - { title: "Price a clear", file: src/score.js, symbol: clearScore }
  - { title: "Track the score", file: src/game.js, symbol: createGame }
  - { title: "Add clear points", file: src/game.js, symbol: landPiece }
  - { title: "Pay for distance", file: src/game.js, symbol: hardDrop }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m06/l13-scoring, m05/l12-held-keys]
---

A short drill. One small function of pure arithmetic in a new file, `src/score.js`, and then two places in your `src/game.js` that already know when something worth points has happened.

| What earns points | How many |
| --- | --- |
| Clearing rows with one piece | `LINE_POINTS[rows]`: 100, 250, 450 or 700 |
| Clearing with piece after piece | `COMBO_POINTS` × the streak so far |
| A hard drop | `HARD_DROP_POINTS` for each row it fell |

All three numbers are in `src/config.js`. The preview's side panel shows your score, and under the well it says what the last award was for.

## Your task

### 1. `clearScore(cleared, combo)` in `src/score.js`

It returns the points for one landing. It only does sums: it doesn't look at the game.

| Parameter | Meaning |
| --- | --- |
| `cleared` | How many rows this piece cleared: `0` to `4` |
| `combo` | How many landings in a row had already cleared something, before this one |

| Rule | Details |
| --- | --- |
| `cleared` is `0` | `0`, whatever `combo` is |
| Otherwise | `LINE_POINTS[cleared]`, plus `COMBO_POINTS` × `combo` |

```js
clearScore(1, 0); // 100
clearScore(4, 0); // 700
clearScore(2, 3); // 250 + 50 × 3 = 400
clearScore(0, 3); // 0
```

### 2. Two new fields in `createGame`, in `src/game.js`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `score` | `0` | The player's points |
| `combo` | `0` | How many landings in a row have cleared at least one row |

### 3. `landPiece` scores the clear

You already have the number of rows cleared there, to add to `game.lines`.

| This landing cleared… | Then, in this order |
| --- | --- |
| At least one row | Add `clearScore(cleared, game.combo)` to `game.score`. Then add one to `game.combo` |
| Nothing | `game.combo` becomes `0` |

### 4. `hardDrop` pays for the distance

| Rule | Details |
| --- | --- |
| Points | `HARD_DROP_POINTS` × the number of rows the piece dropped |
| A hard drop of 0 rows | No points |

Only a hard drop pays this. Gravity, the down key and soft drop earn nothing.

## Try it in play

Pin your scoring code in **Lab**. Compare two landings from the same recording. Change only where you increment the combo and check the first bonus. The first clear should never pay for a streak you haven’t built yet.

## Hints

### How do I get the line points?
The lesson used the number of rows as something other than a number to compare. What is `LINE_POINTS[2]`?

### Why does clearScore(0, 3) have to be 0?
`LINE_POINTS[0]` is `0`, but what about the other half of the sum? Which case needs to be dealt with before you add anything?

### Where do I get `cleared` in landPiece?
`clearRows` returns it. If your code adds it straight to `game.lines` in one line, how could you keep the number around to use twice more?

### My combo bonus is one step too big
In what order do you use `game.combo` and add one to it? Follow the lesson's table for the first clear of a streak: what should its bonus be?

### The combo never goes back to 0
What happens to `game.combo` on a landing where `cleared` is `0`?

### The hard drop's points
`hardDrop` asks for the drop distance to move the piece. How can you use that same number again without asking twice? Would asking again, after the piece has moved, give the same answer?
