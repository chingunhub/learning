---
title: 'Drill: level up'
kind: forge
workspace: blockfall
env: node
summary: Work out the level from the lines and the speed from the level, and make harder play pay more.
focus: ['src/levels.js', 'src/game.js']
parts:
  - { title: "Count levels", file: src/levels.js, symbol: levelFor }
  - { title: "Set the fall speed", file: src/levels.js, symbol: dropIntervalFor }
  - { title: "Start at level one", file: src/game.js, symbol: createGame }
  - { title: "Cross a level boundary", file: src/game.js, symbol: landPiece }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m07/l15-levels, m06/l14-spins]
---

Two one-line functions in a new file, `src/levels.js`, and a few lines in the `landPiece` you already have. After this drill your game gets faster as the player gets better.

| Level | 1 | 2 | 3 | 4 | 5 | 10 | 13 and up |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Lines needed | 0 | 10 | 20 | 30 | 40 | 90 | 120 |
| One drop costs | 500 ms | 400 | 320 | 256 | 205 | 67 | 50 |

The preview's side panel shows the level, and under the well you can read the drop interval gravity is using. The **+10 lines** button hands you ten lines, so you can climb the curve quickly: the level follows at the next landing.

`src/config.js` has three new values: `LINES_PER_LEVEL`, `SPEED_FACTOR` and `MIN_DROP_INTERVAL`.

## Your task

### 1. `levelFor(lines)` in `src/levels.js`

| Rule | Details |
| --- | --- |
| Returns | The level for that many lines cleared: a whole number, starting at `1` |
| Every `LINES_PER_LEVEL` lines | One more level |

```js
levelFor(0);  // 1
levelFor(9);  // 1
levelFor(10); // 2
levelFor(23); // 3
```

### 2. `dropIntervalFor(level)` in `src/levels.js`

| Rule | Details |
| --- | --- |
| Level 1 | `DROP_INTERVAL` |
| Each level after | The level before, times `SPEED_FACTOR`. That's `DROP_INTERVAL * SPEED_FACTOR ** (level - 1)` |
| Rounded | To a whole number of milliseconds, with `Math.round` |
| Never below | `MIN_DROP_INTERVAL` |

```js
dropIntervalFor(1);  // 500
dropIntervalFor(3);  // 320
dropIntervalFor(5);  // 205   (204.8, rounded)
dropIntervalFor(40); // 50    (the floor)
```

### 3. One new field in `createGame`, in `src/game.js`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `level` | `1` | The level, refreshed from the lines after each landing |

### 4. `landPiece` scores by level, then levels up

Two changes, and their order matters.

| Step | Details |
| --- | --- |
| Scoring | The points for the clear (line points and combo) and the spin bonus are each multiplied by `game.level`, as it stands when the piece lands |
| After scoring | `game.level` becomes `levelFor(game.lines)`, and `game.dropInterval` becomes `dropIntervalFor(game.level)` |

Hard-drop points are not multiplied.

```js
// Level 1, 8 lines. A piece clears 2 rows:
// score += 250 × 1.   Then: level 2, dropInterval 400.
// The next piece that clears 2 rows:
// score += (250 + 50) × 2.
```

## Try it in play

Try **+10 lines** before a landing. Compare the fall interval on either side of that lock. The landing uses the old multiplier. The *next* piece gets the faster clock.

## Hints

### Turning lines into a level
How many whole tens are there in 23? Which `Math` function throws away the part after the decimal point? And what has to be added so that 0 lines is level 1, not level 0?

### "To the power of"
The lesson's table wrote level 3 as `500 × 0.8 × 0.8`. How many times is 0.8 used at level 3, at level 2, at level 1? Which operator repeats a multiplication that many times?

### Rounding and the floor
Two `Math` functions: one makes a whole number, one picks the larger of two numbers. Which do you apply first, and does the order change the answer?

### My level 1 isn't 500
What is the power at level 1? If you used `level` and not `level - 1`, what would level 1 be multiplied by?

### Where does the multiplying go?
`landPiece` has two lines that add to `game.score`. Each one gets `* game.level`. Is there a third line that adds to the score somewhere else, and should it change?

### The clear that levels me up scores too much
Which comes first in your `landPiece`: adding the points, or refreshing `game.level`? At which level was that piece played?

### The game doesn't speed up
`update` reads `game.dropInterval`. Where is it set after a landing?
