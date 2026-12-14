---
title: 'Drill: call-outs that float'
kind: forge
workspace: blockfall
env: node
summary: Keep a list of effects with an age, start them when a piece lands, move them on each frame, and paint them floating up and fading.
focus: ['src/fx.js']
parts:
  - { title: "Hold the effects", file: src/fx.js, symbol: createFx }
  - { title: "Slow the motion", file: src/fx.js, symbol: easeOut }
  - { title: "Create a call-out", file: src/fx.js, symbol: addLandingFx }
  - { title: "Advance and expire", file: src/fx.js, symbol: updateFx }
  - { title: "Paint one frame", file: src/fx.js, symbol: drawFx }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'preview.js']
preview: preview.js
needs: [m09/l25-floating-effects, m09/l24-what-happened]
---

One new file, `src/fx.js`, and five small functions. Your game's rules don't change at all.

```viz-flow
{
  colWidth: 190,
  rowHeight: 100,
  nodes: [
    { id: 'note', label: 'a landing note', sub: 'from takeEvents', col: 0, row: 0, color: '#f2a65a' },
    { id: 'add', label: 'addLandingFx', sub: 'starts effects', col: 1, row: 0, color: '#b388eb' },
    { id: 'list', label: 'fx.items', sub: 'each with an age', col: 2, row: 0, color: 'neutral' },
    { id: 'update', label: 'updateFx', sub: 'ages, and removes', col: 2, row: 1, color: '#5aa9e6' },
    { id: 'draw', label: 'drawFx', sub: 'floats and fades', col: 3, row: 0, color: '#7bd389' },
  ],
  edges: [
    { from: 'note', to: 'add' },
    { from: 'add', to: 'list', label: 'push' },
    { from: 'update', to: 'list', label: 'every frame' },
    { from: 'list', to: 'draw', label: 'read' },
  ],
  steps: [
    { focus: ['list'], caption: '**1.** `createFx()` makes the object that holds the list. `easeOut` is the curve the rise will use.' },
    { focus: ['note', 'note>add', 'add', 'add>list'], caption: '**2.** `addLandingFx(fx, landing)` pushes an effect for a spin, and picks one caption to show above the well.' },
    { focus: ['update', 'update>list'], caption: '**3.** `updateFx(fx, dt)` makes every effect older, and drops the finished ones.' },
    { focus: ['list>draw', 'draw'], caption: '**4.** `drawFx(ctx, fx)` paints each one where its age puts it.' },
  ],
}
```

The preview already collects the notes and calls your functions in the right order: open `preview.js` and find the lines. Use its **Spin**, **Mini spin**, **Quad** and **Easy clear** buttons to set a moment up, finish it, and watch.

The numbers you need are in `src/config.js`: `FX_TEXT_LIFE`, `FX_PIECE_LIFE`, `FX_RISE`, `FX_CAPTION_Y` and `TEXT_COLOR`.

## Your task

### 1. `createFx(random)`

Returns `{ items: [], random }`. `random` has a default of `Math.random`; it isn't used until the next drill.

### 2. `easeOut(progress)`

Returns `1 - (1 - progress) * (1 - progress)`.

### 3. `addLandingFx(fx, landing)`

`landing` is a note from the last drill. Each effect is an object pushed onto `fx.items`, starting with `age: 0`.

| When | Push |
| --- | --- |
| `landing.spin` is `'mini'` or `'full'` | `{ kind: 'piece', shape, color, x, y, age: 0, life: FX_PIECE_LIFE }`, with the note's `shape` and `color` |
| Whenever there is a headline (below) | `{ kind: 'text', text, x, y, age: 0, life: FX_TEXT_LIFE }` |

| Field | For a piece | For a line of text |
| --- | --- | --- |
| `x` | `landing.col * CELL` | The middle of the well: `(COLS * CELL) / 2` |
| `y` | `landing.row * CELL` | `FX_CAPTION_Y` (in a strip above the well) |

The piece effect, if there is one, goes on the list first.

A busy landing can report a spin, a streak and a perfect clear all at once. Pick **one headline**. Use `'PERFECT CLEAR'` when `landing.perfect` is true. Otherwise take the first line of `describeLanding(landing)`. If it has no lines, keep the current effects as they are.

**When there’s a new headline**, remove just the old text before you push the new caption. Leave floating pieces in flight.

### 4. `updateFx(fx, dt)`

| Rule | Details |
| --- | --- |
| Every effect | Its `age` goes up by `dt` |
| An effect whose `age` has reached its `life` | Is no longer in `fx.items` |

### 5. `drawFx(ctx, fx)`

For each effect, with `progress = age / life` and `rise = FX_RISE * easeOut(progress)`:

| Setting | A line of text | A piece |
| --- | --- | --- |
| `ctx.globalAlpha` | `1 - progress` | `1 - progress` |
| Colour | `TEXT_COLOR` | The effect's `color` |
| Painted | `ctx.fillText(text, x, y - rise)`, with `ctx.textAlign` set to `'center'` | One small square for each `1` in `shape` |

The small squares are half a cell wide. With `half = CELL / 2`, the square for row `r`, column `c` of the shape is:

```js
ctx.fillRect(x + c * half, y - rise + r * half, half - 1, half - 1);
```

A good font for the text is `'700 22px system-ui, sans-serif'`. When every effect is painted, `ctx.globalAlpha` goes back to `1`.

## Try it in play

Enable **Auto finish**. Play **T triple** and then **Perfect** as soon as the next piece enters. Use **Lab** at ¼×. The copy of the T should keep moving while just the perfect-clear caption occupies the strip above the board.

## Hints

### What does createFx return?
An object with two fields. One of them is the parameter. How do you give a parameter a default?

### How many effects for one landing?
At most two. A spin contributes a floating piece. Which word should win when that spin also clears the entire well?

### Two captions on top of each other
What would you keep in a `filter` if you wanted every old effect except text? Make sure you have new text before you remove the old one.

### Dropping the finished ones
Which array method gives you a new list holding only the items that pass a test? What's the test for "still alive"? And what has to happen to `fx.items` afterwards?

### Why does my effect vanish a frame late, or never?
Compare `age` with `life` after adding `dt`. An effect whose age is exactly its life has finished.

### Everything from progress
The lesson's table has two formulas, one for how solid and one for how far up. Which of them goes through `easeOut`?

### The text is drawn from its left edge
Which setting makes `x` the middle of the text?

### Which cells of the shape get a square?
You've walked a shape's rows and columns before, in `pieceCells`. Here the piece has no `row` and `col` of its own: where do `x` and `y` come from?

### Everything is faint afterwards
`drawFx` sets `globalAlpha` for each effect. What does it leave it at when the loop ends, and what should that be?
