---
title: 'Drill: back-to-back and the perfect clear'
kind: forge
workspace: blockfall
env: node
summary: Reward difficult clears made in a row, and a clear that empties the well.
focus: ['src/score.js', 'src/grid.js', 'src/game.js']
parts:
  - { title: "Identify difficult clears", file: src/score.js, symbol: isDifficult }
  - { title: "Check for an empty well", file: src/grid.js, symbol: isEmptyGrid }
  - { title: "Remember the chain", file: src/game.js, symbol: createGame }
  - { title: "Combine the rewards", file: src/game.js, symbol: landPiece }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'preview.js']
preview: preview.js
needs: [m08/l20-bigger-rewards, m08/l19-a-beat]
---

Two small questions, one small memory, and a tidier way of adding up a landing's points. Everything in `src/game.js` happens in the second half of the landing, the function you split off in the last drill.

| Reward | When | Worth |
| --- | --- | --- |
| Back-to-back | A difficult clear, when the last clear was difficult too | This landing's clear and spin points × `BACK_TO_BACK_FACTOR`, rounded |
| Perfect clear | A clear that leaves the well empty | `PERFECT_CLEAR_POINTS`, on top |

Both are then multiplied by the level, with the rest of the landing's points. Under the well, the preview shows whether the next difficult clear would be back-to-back.

`src/config.js` has two new values: `BACK_TO_BACK_FACTOR` and `PERFECT_CLEAR_POINTS`.

## Your task

### 1. `isDifficult(cleared, spin)` in `src/score.js`

Add it and export it. It returns `true` or `false`.

| `cleared` | `spin` | Returns |
| --- | --- | --- |
| `4` | either | `true` |
| `1`, `2` or `3` | `true` | `true` |
| `1`, `2` or `3` | `false` | `false` |
| `0` | either | `false` |

### 2. `isEmptyGrid(grid)` in `src/grid.js`

Add it and export it. It returns `true` if every cell of the grid is `null`, and `false` if even one isn't. It changes nothing.

### 3. One new field in `createGame`, in `src/game.js`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `backToBack` | `false` | `true` when the last clear was a difficult one |

### 4. The second half of the landing adds its points up, then pays once

Gather the landing's points in one local variable instead of adding to `game.score` twice.

| Step | Details |
| --- | --- |
| The clear | As now: `clearScore(cleared, game.combo)` if rows were cleared, and the combo rules unchanged |
| The spin | As now: `SPIN_POINTS[cleared]` if it was a spin, and `game.spins` goes up |
| Back-to-back | Only if rows were cleared. If the clear is difficult **and** `game.backToBack` is `true`: the points so far become `Math.round(points * BACK_TO_BACK_FACTOR)`. Then `game.backToBack` becomes whether this clear was difficult |
| Perfect clear | Only if rows were cleared. If the grid is now empty: add `PERFECT_CLEAR_POINTS`. This bonus is not multiplied by the back-to-back factor |
| Pay | `game.score += points * game.level`, once. Then the level and the rest, as now |

A landing that clears nothing leaves `game.backToBack` exactly as it was.

```js
// Level 1. A four-row clear, then two pieces that clear nothing, then another four-row clear:
// 700          backToBack: false → true
// 0, 0         backToBack stays true
// 700 + 50×0, × 1.5 = 1050
```

## Try it in play

Enable **Auto finish** and choose **Quad** twice, then **T triple**, **Easy clear** and **Perfect**. The buttons set up the board and send keys. Your code owns the result. Compare the chain after each. The change in points includes hard-drop points too.

## Hints

### isDifficult
There are two ways to be difficult. What joins two conditions when either one is enough? And one of them is itself two conditions that must both hold.

### isEmptyGrid
The lesson nested one `every` inside another. What's the question for a single cell?

### Where do I add things up?
Find the two lines in your landing code that add to `game.score`. If each one added to a local variable instead, where would the single `game.score +=` go, and what would it multiply by?

### The first four-row clear already gets the bonus
In what order do you use `game.backToBack` and set it? Follow the lesson's table: what is it going **in** to the first clear?

### The chain breaks when a piece clears nothing
Where is `game.backToBack` set? Is that line inside the "rows were cleared" case, or does it run on every landing?

### A spin that clears nothing breaks, or starts, the chain
What does `isDifficult(0, true)` return? And is the back-to-back step only reached when rows were cleared?

### The perfect clear is never paid
When do you ask whether the grid is empty: before or after the rows are removed?

### The perfect clear is worth 3000 after a back-to-back
Which comes first in your code: multiplying by the factor, or adding the perfect clear bonus? Which order leaves the bonus out of the multiplication?
