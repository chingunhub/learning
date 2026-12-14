---
title: 'Drill: spins'
kind: forge
workspace: blockfall
env: node
summary: Tell when a piece is wedged, remember whether the last action was a turn, and pay a bonus when both are true at the lock.
focus: ['src/collision.js', 'src/game.js']
parts:
  - { title: "Check three blocked moves", file: src/collision.js, symbol: isWedged }
  - { title: "Track the last action", file: src/game.js, symbol: createGame }
  - { title: "Remember a turn", file: src/game.js, symbol: tryRotate }
  - { title: "Handle zero distance", file: src/game.js, symbol: hardDrop }
  - { title: "Reward the spin", file: src/game.js, symbol: landPiece }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m06/l14-spins, m06/l13-scoring]
---

Your game will now notice the hardest move in it. A piece that locks **wedged in**, when the last thing that moved it was a **turn**, has spun into place, and earns a bonus.

```viz-grid
{
  title: 'A spin, in three pictures',
  size: 24,
  boards: [
    { title: 'Turned to point left', rows: ['........', '....TSS.', 'JJJTT.LL', 'JJJJTLLL'], note: 'resting in the open column' },
    { title: 'Turned again', rows: ['........', '.....SS.', 'JJJTTTLL', 'JJJJTLLL'], mark: [[2, 5]], note: 'the arm swings under' },
    { title: 'At the lock', rows: ['........', '.....SS.', 'JJJTTTLL', 'JJJJTLLL'], mark: [[1, 5]], note: 'last action: a turn. Wedged: yes' },
  ],
}
```

To try it, press the preview's **T slot** button. It builds that slot and gives you a T. Press **Z** to point it left, hold **↓** until it rests, then press **Z** again and wait for it to lock. Under the well you should see the award named as a spin.

`src/config.js` has one new value: `SPIN_POINTS`, a table indexed by rows cleared.

## Your task

### 1. `isWedged(grid, piece)` in `src/collision.js`

Add it and export it. It returns `true` or `false`, and changes nothing.

| Rule | Details |
| --- | --- |
| `true` | The piece would collide one column left, **and** one column right, **and** one row up |
| `false` | It could move in at least one of those three directions |

### 2. Two new fields in `createGame`, in `src/game.js`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `lastTurn` | `false` | `true` when the last thing that moved the piece in play was a turn |
| `spins` | `0` | How many spins have been scored this game |

### 3. Remember the last action

| When | `game.lastTurn` becomes |
| --- | --- |
| `tryRotate` turned the piece | `true` |
| `tryMove` moved the piece | `false` |
| Either one was refused | No change |
| A new piece comes into play, after a landing or a hold | `false` |

### 4. `hardDrop` only moves when there's somewhere to go

A hard drop of `0` rows must leave `game.lastTurn` as it is. If your `hardDrop` calls `tryMove` whatever the distance, a move of nothing "works" and forgets the turn.

### 5. `landPiece` detects and pays the spin

| Step | Details |
| --- | --- |
| First, before locking | It's a spin if `game.lastTurn` is `true` and the piece is wedged. Keep the answer |
| Then | Lock, clear, count lines and score the clear, as now |
| If it was a spin | Add `SPIN_POINTS[cleared]` to `game.score`, on top of the line points, and add one to `game.spins` |

A spin doesn't change the combo rules: the combo still depends only on whether rows were cleared.

```js
// A T wedged under an overhang, last action a turn, completing 2 rows, combo 0:
landPiece(game);
// game.score went up by LINE_POINTS[2] + SPIN_POINTS[2], and game.spins by 1
```

## Try it in play

Record the T slot in **Lab**. Rewind to the turn just before lock. Finish once by waiting and once by pressing Space at distance zero. If the award changes, find the last write to `lastTurn`.

## Hints

### Writing isWedged
You need three candidates, each a copy of the piece one cell over. Which field changes for left and right, and which for up? What joins three conditions so that all of them have to be true?

### Where does lastTurn get set?
`tryMove` and `tryRotate` each have a spot where they know the action worked. You've put something there before, in the lock delay drill. What value goes with which function?

### Every landing in a tight spot counts as a spin
Is `landPiece` checking `game.lastTurn` as well as `isWedged`? And is `lastTurn` put back to `false` when a new piece comes into play?

### Nothing ever counts as a spin
Where in `landPiece` do you ask whether the piece is wedged: before `lockPiece`, or after? What does the grid look like to a candidate one cell over, once the piece's own blocks are in it?

### A spin followed by a hard drop isn't scored
The piece is resting, so its drop distance is `0`. What does your `hardDrop` do with that `0`? What happens to `lastTurn` if `tryMove(game, 0, 0)` runs?

### Which bonus?
`SPIN_POINTS` is indexed the same way as `LINE_POINTS`. Which number do you have in `landPiece` that says how many rows went?

### A hold in the middle
If the player turns a piece and then holds it, the next piece hasn't been turned. Where does a new piece come into play in your code, and is `lastTurn` cleared in every one of those places?
