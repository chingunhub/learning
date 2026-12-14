---
title: 'Drill: the ghost and the hard drop'
kind: forge
workspace: blockfall
env: node
summary: Work out how far a piece can fall, draw a ghost where it will land, and drop it there with the space bar.
focus: ['src/collision.js', 'src/render.js', 'src/game.js', 'src/input.js']
parts:
  - { title: "Measure the fall", file: src/collision.js, symbol: dropDistance }
  - { title: "Paint the landing", file: src/render.js, symbol: drawGhost }
  - { title: "Drop and lock", file: src/game.js, symbol: hardDrop }
  - { title: "Connect Space", file: src/input.js, symbol: handleKey }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m05/l10-where-it-lands, m04/l9-hold]
---

Four small additions, one in each of four files you already own. The first one is the important one: the other three all lean on it.

```viz-flow
{
  colWidth: 200,
  rowHeight: 96,
  nodes: [
    { id: 'dist', label: 'dropDistance', sub: 'src/collision.js', col: 0, row: 0, color: '#f06c9b' },
    { id: 'ghost', label: 'drawGhost', sub: 'src/render.js', col: 1, row: 0, color: '#7bd389' },
    { id: 'drop', label: 'hardDrop', sub: 'src/game.js', col: 1, row: 1, color: '#5aa9e6' },
    { id: 'key', label: 'handleKey', sub: 'the space bar', col: 2, row: 1, color: '#b388eb' },
  ],
  edges: [
    { from: 'dist', to: 'ghost', label: 'where to draw' },
    { from: 'dist', to: 'drop', label: 'how far to move' },
    { from: 'key', to: 'drop', label: 'asks' },
  ],
  steps: [
    { focus: ['dist'], caption: '**1.** `dropDistance(grid, piece)` counts how many rows the piece could fall.' },
    { focus: ['dist>ghost', 'ghost'], caption: '**2.** `drawGhost(ctx, grid, piece)` paints a faint copy that many rows lower.' },
    { focus: ['dist>drop', 'drop'], caption: '**3.** `hardDrop(game)` moves the piece that many rows and lands it.' },
    { focus: ['key', 'key>drop', 'drop'], caption: '**4.** The space bar asks for a hard drop.' },
  ],
}
```

The preview draws the well, then your ghost, then your piece. Under the well it shows the drop distance your function returns for the piece in play.

`src/config.js` has one new value: `GHOST_ALPHA`.

## Your task

### 1. `dropDistance(grid, piece)` in `src/collision.js`

Add it and export it. It returns a whole number.

| Rule | Details |
| --- | --- |
| Returns | How many rows the piece could move down from where it is before it would collide |
| A piece that is already resting | `0` |
| The grid and the piece | Not changed |

```js
const grid = createGrid();          // empty
dropDistance(grid, createPiece('T')); // 18: its blocks go from rows 0 and 1 to rows 18 and 19
```

### 2. `drawGhost(ctx, grid, piece)` in `src/render.js`

Add it and export it.

| Rule | Details |
| --- | --- |
| Where | The cells the piece would cover after falling its drop distance |
| Colour | The piece's own colour |
| How solid | Drawn with `ctx.globalAlpha` set to `GHOST_ALPHA` |
| Afterwards | `ctx.globalAlpha` is `1` again |
| The piece | Not changed: its `row` is the same after the call |

You have a function that paints a piece. A ghost is a piece somewhere else.

### 3. `hardDrop(game)` in `src/game.js`

Add it and export it.

| Rule | Details |
| --- | --- |
| The piece in play | Ends up locked into the well where its ghost was |
| Then | Everything a landing does: rows clear, lines count, the next piece comes into play |
| `game.dropTimer` | Set to `0`, so the new piece gets a whole interval |
| The game is over | Nothing happens |

### 4. One more key in `handleKey`, in `src/input.js`

| `key` | Asks for |
| --- | --- |
| `' '` (one space: the space bar) | A hard drop |

## Try it in play

Before pressing Space, read the distance and point to the ghost. Can you give the preview a landing with distance zero? A hard drop must still lock there.

## Hints

### How do I count?
The lesson asked "could it be one row lower? two rows lower?" and stopped at the first no. What kind of loop keeps going while an answer is still yes? What are you asking `collides` each time round?

### Making the lower piece
In `tryMove` you made a copy of the piece at a different row. Here the row depends on how far you've counted. What is the row of the copy you're asking about?

### My distance is one too many, or one too few
Try it by hand for a piece that's resting. One row lower collides. How many times should your loop have counted by then?

### Where does the ghost go?
What's the ghost's row, in terms of the piece's row and one function call? And which function already paints any piece you hand it?

### Everything on screen goes faint
The lesson warned about a setting that stays set. After the ghost is painted, what should `ctx.globalAlpha` be?

### The piece itself jumps to the bottom
Is `drawGhost` changing `piece.row`? How did `tryMove` avoid changing the real piece when it only wanted to ask a question?

### What does hardDrop need to call?
You have a function that moves the piece by some rows, and a function that lands it. In which order?

### The space bar's name
`event.key` for the space bar is a string that holds a single space character.
