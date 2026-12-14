---
title: 'Drill: the beat and the flash'
kind: forge
workspace: blockfall
env: node
summary: Find full rows without removing them, hold a short beat before they go, and flash them while it lasts.
focus: ['src/grid.js', 'src/game.js', 'src/render.js']
parts:
  - { title: "Find complete rows", file: src/grid.js, symbol: fullRows }
  - { title: "Start a clear timer", file: src/game.js, symbol: createGame }
  - { title: "Name the clearing state", file: src/game.js, symbol: gameState }
  - { title: "Begin the flash", file: src/game.js, symbol: landPiece }
  - { title: "Finish on time", file: src/game.js, symbol: update }
  - { title: "Keep the board visible", file: src/render.js, symbol: drawOverlay }
  - { title: "Draw the flash", file: src/render.js, symbol: drawClearing }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'preview.js']
preview: preview.js
needs: [m08/l19-a-beat, m08/l18-half-turn]
---

This is the biggest change in the polish part, because it reaches into `landPiece`, the busiest function you have. Take it in the order below: each step can be checked before you start the next.

```viz-flow
{
  colWidth: 200,
  rowHeight: 100,
  nodes: [
    { id: 'land', label: 'landPiece', sub: 'spin? lock. find rows', col: 0, row: 0, color: '#5aa9e6' },
    { id: 'beat', label: 'the beat', sub: 'game.clearing, in update', col: 1, row: 0, color: '#f7d06b' },
    { id: 'finish', label: 'the second half', sub: 'clear, score, level, spawn', col: 2, row: 0, color: '#7bd389' },
  ],
  edges: [
    { from: 'land', to: 'beat', label: 'rows are full' },
    { from: 'beat', to: 'finish', label: 'clearDelay has passed' },
    { from: 'land', to: 'finish', label: 'no full rows: at once', dashed: true },
  ],
  steps: [
    { focus: ['land'], caption: '`landPiece` keeps its first three jobs: decide the spin, lock the piece, and now **find** the full rows.' },
    { focus: ['land>finish', 'finish'], caption: 'With no full rows, the second half runs straight away. Nothing changes for an ordinary landing.' },
    { focus: ['land>beat', 'beat'], caption: 'With full rows, `landPiece` stores `{ rows, timer: 0, spin }` in `game.clearing` and stops there.' },
    { focus: ['beat>finish', 'finish'], caption: '`update` runs the timer. When it reaches `game.clearDelay`, the second half runs, and `game.clearing` goes back to `null`.' },
  ],
}
```

The second half is everything `landPiece` does today after locking: clearing the rows, lines, score, combo, spin bonus, level, speed, the next piece and `canHold`. Move it into a function of its own, so it can be called from two places.

`src/config.js` has two new values: `CLEAR_DELAY` and `FLASH`.

## Your task

### 1. `fullRows(grid)` in `src/grid.js`

Add it and export it.

| Rule | Details |
| --- | --- |
| Returns | An array of the indexes of the full rows, from the top down |
| No full rows | An empty array |
| The grid | Not changed |

### 2. Two new fields in `createGame`, in `src/game.js`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `clearing` | `null` | During the beat: `{ rows, timer, spin }`. Otherwise `null` |
| `clearDelay` | `CLEAR_DELAY` | How long the beat lasts, in milliseconds |

### 3. A fifth state in `gameState`

| Check, in this order | The state is |
| --- | --- |
| over, then not started, then paused | As now |
| `game.clearing` is not `null` | `'clearing'` |
| Otherwise | `'playing'` |

### 4. `landPiece` stops at the beat

| After locking, `fullRows(game.grid)` is… | Then |
| --- | --- |
| Empty | The second half runs at once, as today |
| Not empty | `game.clearing` becomes `{ rows, timer: 0, spin }`, where `rows` is that list and `spin` is the answer decided before the lock. Nothing else happens yet: no rows removed, no score, no new piece |

### 5. `update` runs the beat

| The state is… | `update` does |
| --- | --- |
| `'clearing'` | Adds `dt` to `game.clearing.timer`. If it has reached `game.clearDelay`: sets `game.clearing` to `null` and runs the second half, with the `spin` that was stored. Nothing else this frame: no key repeat, no gravity |
| `'playing'` | Everything it does now |
| Anything else | Nothing |

### 6. `drawOverlay` stays quiet during the beat, in `src/render.js`

It should draw only for a state that has a message in `MESSAGES`. `'playing'` and `'clearing'` have none, so nothing is drawn for them.

### 7. `drawClearing(ctx, game)` in `src/render.js`

Add it and export it.

| Rule | Details |
| --- | --- |
| `game.clearing` is `null` | Draws nothing |
| Otherwise | For each row in `game.clearing.rows`: a rectangle `FLASH` in colour, across the whole width of the well and one cell high |
| How solid | `ctx.globalAlpha` is `1 - progress`, where progress is `game.clearing.timer / game.clearDelay` |
| Afterwards | `ctx.globalAlpha` is `1` again |

## Try it in play

Open **Lab**. Turn on **Auto finish** and choose **Quad**. Both the setup and the Space press run through your game. Advance the recording frame by frame. Watch the score and row count on either side of the flash. This becomes your baseline for the instant clears in Game feel studio.

## Hints

### fullRows
You have a loop in `clearRows` that asks every row whether it's full. What would you do with a full row's index here, if not cut the row out?

### Splitting landPiece
Find the line in `landPiece` that calls `clearRows`. Everything from that line to the end is the second half. If you move it into a function, what does that function need to be handed that was worked out in the first half?

### The rows vanish straight away
Does the first half still call `clearRows`? It should only **look**, with `fullRows`.

### Nothing happens after the beat starts
What does the first line of `update` do when the state isn't `'playing'`? Is `'clearing'` being turned away with the others?

### The second half needs the spin
It was decided before the lock, many frames ago. Where did `landPiece` put it? Read it out of `game.clearing` **before** you set `game.clearing` to `null`.

### A piece appears and falls during the flash
Once the beat is handled in `update`, does the function go on to run gravity in the same call? What statement stops it there?

### The well goes dark for a moment on every clear
Which states does your `drawOverlay` draw for? What does `MESSAGES['clearing']` give you, and how could that decide whether to draw?

### How wide and how tall is the flash?
One row of the well is `COLS * CELL` wide and `CELL` high. Where is the top of row 18, in pixels?

### Everything is faint after a clear
What should `ctx.globalAlpha` be when `drawClearing` has finished?
