---
title: 'Drill: mirrored kicks and a half turn'
kind: forge
workspace: blockfall
env: node
summary: Derive a mirrored kick table for counter-clockwise turns, and add a half turn on its own key.
focus: ['src/kicks.js', 'src/game.js', 'src/input.js']
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'preview.js']
preview: preview.js
needs: [m08/l18-fair-turns, m08/l17-handling]
---

One new function in your `src/kicks.js`, a few lines in `tryRotate`, and one key. After this drill, turning left is the mirror image of turning right, and your game has a third way to turn.

| `direction` | The turn | The matrix | The kicks |
| --- | --- | --- | --- |
| `1` | A quarter clockwise | `rotateRight(shape)` | `KICKS` |
| `-1` | A quarter counter-clockwise | `rotateLeft(shape)` | `mirrorKicks(KICKS)` |
| `2` | A half turn | `rotateRight(rotateRight(shape))` | `KICKS` |

In the preview, **A** is the half-turn key. To feel the mirroring, click a block into the well right under the middle of a T, let the T come to rest on it, and turn it each way.

## Your task

### 1. `mirrorKicks(kicks)` in `src/kicks.js`

Add it and export it.

| Rule | Details |
| --- | --- |
| Returns | A new list, the same length and in the same order |
| Each entry `[dRow, dCol]` | Becomes `[dRow, -dCol]` |
| The list it was given, and its entries | Not changed |

```js
mirrorKicks([[0, 0], [0, -1], [-1, 0], [0, 2]]);
// [[0, 0], [0, 1], [-1, 0], [0, -2]]
```

### 2. `tryRotate` knows three directions, in `src/game.js`

| `direction` | Change |
| --- | --- |
| `1` | None: as now |
| `-1` | Searches `mirrorKicks(KICKS)` in place of `KICKS` |
| `2` | New. The matrix is turned twice, and that result is tried **once**, with `KICKS` |

Everything else about a turn stays: a turn that fits nowhere changes nothing and returns `false`, and one that works keeps the piece's type and colour.

### 3. One more key in `handleKey`, in `src/input.js`

| `key` | Asks for |
| --- | --- |
| `'a'` | A half turn: `tryRotate(game, 2)` |

Put it with the other turn keys, below the gate, so it only works while playing.

## Hints

### Writing mirrorKicks
Which array method makes a new list by doing something to every item? Each item is a pair: what does the new pair look like?

### Taking a pair apart
Your loops in `findKick` unpack `[dRow, dCol]` from each entry. The same square brackets work in the parameter of the function you hand to `map`.

### Counter-clockwise turns are still kicked the same way as clockwise ones
Which table does `tryRotate` hand to `findKick` when `direction` is `-1`? Is it the same one in every case?

### Where does the half turn's matrix come from?
You have a function for a quarter turn. What do you get if you hand its result back to it?

### The half turn is refused when a quarter turn doesn't fit
Is `tryRotate(game, 2)` calling `tryRotate` twice? The lesson said the matrix is turned twice and the result tried once. What's the difference when the half-way position is blocked?

### Three cases
`direction` used to be one of two values, so one `? :` was enough. With three, what kind of statement lets you set both the shape and the table in each case?
