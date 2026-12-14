---
title: 'Drill: say what happened'
kind: forge
workspace: blockfall
env: node
summary: Tell full spins from mini spins, count the back-to-back chain, leave a note about every landing, and turn a note into words.
focus: ['src/collision.js', 'src/score.js', 'src/game.js']
parts:
  - { title: "Classify the spin", file: src/collision.js, symbol: spinKind }
  - { title: "Remember a kick", file: src/game.js, symbol: tryRotate }
  - { title: "Score the spin type", file: src/score.js, symbol: clearScore }
  - { title: "Count the chain", file: src/game.js, symbol: landPiece }
  - { title: "Hand over landing notes", file: src/game.js, symbol: takeEvents }
  - { title: "Name the landing", file: src/score.js, symbol: describeLanding }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'preview.js']
preview: preview.js
needs: [m09/l24-what-happened, m08/l22-remember-the-best]
---

Nothing new appears in the well in this drill. You're giving the game a voice: after it, every landing leaves a note that says exactly what it was, and one function can turn that note into the words a player knows.

The preview prints those words under the well. Its **Spin** and **Mini spin** buttons each stand an S beside a gap. For **Spin** press **X**, for **Mini spin** press **Z**, then wait a moment for the piece to lock and read what your game calls it.

`src/config.js` has two new values for this drill: `MINI_SPIN_POINTS` and `CLEAR_NAMES`.

## Your task

### 1. `spinKind(grid, piece, lastTurn, kicked)` in `src/collision.js`

Add it and export it. It returns one of three words, and changes nothing.

| Check, in this order | Returns |
| --- | --- |
| `lastTurn` is `false` | `'none'` |
| The piece could move one column left, or one column right | `'none'` |
| The piece could not move one row up | `'full'` |
| It could move up, and `kicked` is `true` | `'mini'` |
| Otherwise | `'none'` |

### 2. Remember whether the last turn was kicked, in `src/game.js`

| Where | What |
| --- | --- |
| `createGame` | A new field, `lastKicked: false` |
| `tryRotate`, when a turn worked | `game.lastKicked` is `true` if the piece ended up in a different place from where it was first tried, and `false` if it turned on the spot |
| A new piece comes into play | `game.lastKicked` becomes `false`, with `lastTurn` |

### 3. Spins are words now, in `src/game.js` and `src/score.js`

| Where | Change |
| --- | --- |
| `landPiece` | The spin is `spinKind(game.grid, game.piece, game.lastTurn, game.lastKicked)`: a word, not `true` or `false`. It's kept across the beat as before |
| `isDifficult(cleared, spin)` in `src/score.js` | `spin` is a word. A clear is difficult if it is four rows, or if rows were cleared and the spin is `'mini'` or `'full'` |
| `spinPoints(spin, cleared)` in `src/score.js`, new | `SPIN_POINTS[cleared]` for `'full'`, `MINI_SPIN_POINTS[cleared]` for `'mini'`, `0` for `'none'` |
| Scoring a landing | A spin of either kind adds `spinPoints(spin, cleared)` and counts in `game.spins`. `'none'` adds nothing |

Anywhere your code asked `if (spin)`, it now has to ask `spin !== 'none'`.

### 4. The chain is a count, in `src/game.js`

`game.backToBack` becomes a number, starting at `0`: how many difficult clears have been made in a row.

| A landing… | `game.backToBack` | The back-to-back bonus |
| --- | --- | --- |
| Makes a difficult clear | Goes up by one | Applies if the count was above `0` **before** this clear |
| Makes an easy clear | Becomes `0` | No |
| Clears nothing | Unchanged | No |

### 5. Leave a note, and hand notes over, in `src/game.js`

`createGame` gets one more field, `events: []`. At the end of every landing's scoring, push one object onto it:

| Field | Value |
| --- | --- |
| `kind` | `'landing'` |
| `type`, `shape`, `color`, `row`, `col` | Of the piece that locked |
| `rows` | How many rows it cleared |
| `spin` | `'none'`, `'mini'` or `'full'` |
| `combo` | `game.combo` after this landing |
| `chain` | `game.backToBack` after this landing |
| `broke` | If this landing ended a chain, how long the chain was. Otherwise `0` |
| `perfect` | `true` if it emptied the well |
| `points` | What the landing added to the score |

The piece that locked is still `game.piece` until the next one is placed. Read what you need from it before that happens.

Then add and export `takeEvents(game)`: it returns the list of notes, and leaves `game.events` as a new, empty list.

### 6. `describeLanding(landing)` in `src/score.js`

Add it and export it. It takes one note and returns a list of lines, in this order, leaving out any that don't apply:

| When | The line |
| --- | --- |
| A spin | `'MINI'` if it was a mini, then the piece's letter and `-SPIN`, then the name of the clear, joined by single spaces. With no rows there's no name: `'T-SPIN'`, `'MINI S-SPIN DOUBLE'` |
| No spin, and rows were cleared | The name of the clear from `CLEAR_NAMES`: `'TRIPLE'` |
| `chain` is 2 or more | `'BACK-TO-BACK x'` and the count: `'BACK-TO-BACK x3'` |
| `combo` is 2 or more | The count, then `' COMBO'`: `'4 COMBO'` |
| `perfect` | `'PERFECT CLEAR'` |

A landing with nothing to say returns `[]`.

## Try it in play

Try **T triple** with Z, then Space. Check that the note reports a turn and three rows. Then enable **Auto finish** and try **Perfect**. You can now inspect a longer report without building a chain by hand. Setups preserve your run but never set a personal best.

## Hints

### The order in spinKind
Each row of the brief's table is one check that can answer at once. Which three candidates do you need, and which ones does `isWedged` already show you how to build?

### Was the turn kicked?
In `tryRotate` you have two pieces: the one you handed to `findKick`, and the one it gave back. When are they in the same place?

### Everything is a spin now, or nothing is
Search `src/game.js` and `src/score.js` for places that test `spin`. Is any of them still treating it as true-or-false? What does `if ('none')` do?

### The chain bonus applies to the first hard clear
In what order do you look at `game.backToBack` and change it? What was the count before this clear?

### What goes in `broke`?
At the moment an easy clear ends a chain, the old count is about to be thrown away. Where could you put it first?

### The note has the wrong piece in it
By the time you build the note, has the next piece already been placed? Keep the locked piece in a variable at the top of the function.

### takeEvents returns an empty list every time
Are you emptying the list before you've kept hold of it? And is the list you return the same one you then empty with `length = 0`?

### Building a line out of parts
The lesson put the parts in an array, dropped the empty ones, and joined the rest. Which parts can be empty for a spin?
