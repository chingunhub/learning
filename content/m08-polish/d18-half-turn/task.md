---
title: 'Drill: a half turn'
kind: forge
workspace: blockfall
env: node
summary: Add a third kind of turn, straight to the opposite facing, with a short kick list of your own and a key.
focus: ['src/kicks.js', 'src/game.js', 'src/input.js']
parts:
  - { title: "Choose half-turn offsets", file: src/kicks.js, symbol: HALF_KICKS }
  - { title: "Apply a half turn", file: src/game.js, symbol: tryRotate }
  - { title: "Bind the half turn", file: src/input.js, symbol: handleKey }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'preview.js']
preview: preview.js
needs: [m08/l18-half-turn, m08/l17-handling]
---

A short list in your `src/kicks.js`, a third direction in `tryRotate`, and one key. In the preview, **A** is the half-turn key.

| `direction` | The turn | The matrix | The kicks |
| --- | --- | --- | --- |
| `1` | A quarter clockwise | `rotateRight(shape)` | `kicksFor(piece, to)`, as now |
| `-1` | A quarter counter-clockwise | `rotateLeft(shape)` | `kicksFor(piece, to)`, as now |
| `2` | A half turn | `rotateRight(rotateRight(shape))` | `HALF_KICKS` |

## Your task

### 1. `HALF_KICKS` in `src/kicks.js`

Export a list of `[dRow, dCol]` pairs: your kicks for a half turn. It's yours to design, like your first list in step 7. It has to manage these:

| A half turn that has to work | The kick it needs |
| --- | --- |
| A piece with room turns without moving | In place, first |
| A piece lying on the floor | One row up |
| A piece standing against the left wall | One column right |
| A piece standing against the right wall | One column left |

Use at most eight candidates. Each can move the piece at most one cell along either axis. None can move it down.

### 2. `tryRotate` knows a third direction, in `src/game.js`

| For `direction` `2` | Details |
| --- | --- |
| The new facing | The same line as now: `(game.piece.rotation + direction + 4) % 4` |
| The matrix | Turned twice |
| The kicks | `HALF_KICKS`, searched **once**, with `findKick` |

Directions `1` and `-1` stay exactly as they are. A half turn that fits nowhere changes nothing and returns `false`.

### 3. One more key in `handleKey`, in `src/input.js`

| `key` | Asks for |
| --- | --- |
| `'a'` | A half turn: `tryRotate(game, 2)` |

Put it with the other turn keys, below the gate, so it only works while playing.

## Try it in play

Try A in open space, rewind in **Lab**, then try X twice. Confirm the same final facing. Find a tight spot where a quarter turn needs a kick. Compare the final position too.

## Hints

### Where does the half turn's matrix come from?
You have a function for a quarter turn. What do you get if you hand its result back to it?

### Does the facing line need changing?
Try it by hand with `direction` as `2`, from each of the four facings. Does it land on the opposite one every time?

### The half turn is refused when a quarter turn doesn't fit
Is `tryRotate(game, 2)` calling `tryRotate` twice? The lesson said the matrix is turned twice and the result tried once. What's the difference when the position in between is blocked?

### Two things differ, the rest is shared
`tryRotate` chooses a matrix and a list of kicks, and then does the same thing whichever turn it was. Where could an `if` go so that only those two choices depend on the direction?

### A half turn on the floor is refused
Turned half-way round, which rows does a flat piece's blocks move to? Which entry of your list lifts it clear?

### The piece twists into gaps on a half turn
Does your list have a kick that goes down, or further than one cell? The brief asks for neither.
