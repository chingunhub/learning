---
title: 'Drill: make it fall'
kind: forge
workspace: blockfall
env: node
summary: Write the game loop and the drop timer, and watch a piece fall.
focus: ['src/loop.js', 'src/game.js']
parts:
  - { title: "Schedule the next frame", file: src/loop.js, symbol: startLoop }
  - { title: "Turn time into drops", file: src/game.js, symbol: update }
readonly: ['src/config.js', 'preview.js']
preview: preview.js
needs: [m01/l3-loop-and-gravity]
---

Time to make something move. You'll write the two halves from the lesson: a **loop** that measures how long each frame took, and an **update** that turns that time into falling.

The preview wires them together like this, and you can read it in `preview.js`:

```js
startLoop((dt) => {
  update(game, dt);            // change the data
  drawGrid(ctx, game.grid);    // paint the data
  drawPiece(ctx, game.piece);
});
```

```viz-flow
{
  colWidth: 210,
  rowHeight: 96,
  nodes: [
    { id: 'raf', label: 'Browser', sub: 'requestAnimationFrame', col: 0, row: 0, color: 'neutral' },
    { id: 'loop', label: 'startLoop', sub: 'measures dt', col: 1, row: 0, color: '#5aa9e6' },
    { id: 'update', label: 'update', sub: 'drop timer', col: 2, row: 0, color: '#f2a65a' },
    { id: 'draw', label: 'draw', sub: 'your render.js', col: 2, row: 1, color: '#7bd389' },
  ],
  edges: [
    { from: 'raf', to: 'loop', label: 'now' },
    { from: 'loop', to: 'update', label: 'dt' },
    { from: 'update', to: 'draw' },
    { from: 'loop', to: 'raf', label: 'next, please', dashed: true },
  ],
  steps: [
    { focus: ['raf', 'raf>loop', 'loop'], caption: 'The browser calls your loop with a timestamp. **You write this part** in `src/loop.js`: work out `dt` and pass it on.' },
    { focus: ['loop>update', 'update'], caption: '`update(game, dt)` saves the time up and drops the piece. **You write this part** in `src/game.js`.' },
    { focus: ['update>draw', 'draw'], caption: 'Then the frame is painted, with the functions from your last two drills.' },
    { focus: ['loop>raf', 'raf'], caption: 'And the loop asks the browser for the next frame.' },
  ],
}
```

The preview shows each frame's `dt` and the drop timer filling up under the canvas. Its buttons change the speed. Nothing stops the piece at the floor yet, so the preview starts a new piece when one falls out of the well. Stopping is the next drill.

## Your task

### 1. `startLoop(onFrame)` in `src/loop.js`

Runs `onFrame(dt)` once per frame, for as long as the page is open.

| Rule | Details |
| --- | --- |
| Start | Ask the browser for a frame with `requestAnimationFrame`. Don't call `onFrame` yourself before the browser calls back |
| Every frame | Call `onFrame(dt)` exactly once, then ask for the next frame |
| `dt` | The milliseconds since the previous frame: this frame's timestamp minus the last one's |
| The first frame | Has no previous frame, so its `dt` is `0` |
| A very long frame | A `dt` above `MAX_FRAME` (from `src/config.js`) is passed on as `MAX_FRAME` |

The timestamps don't start at 0. The first one might be `1000` or `48213.6`.

### 2. `update(game, dt)` in `src/game.js`

Moves the game forward by `dt` milliseconds. For now that means gravity.

`createGame()` is written for you at the top of the file. Read it: it shows what a `game` object holds.

| Field | Meaning |
| --- | --- |
| `game.piece` | The piece in play. Falling one row is `row + 1` |
| `game.dropTimer` | Time saved up towards the next drop, in milliseconds |
| `game.dropInterval` | The price of one drop, in milliseconds |

| Rule | Details |
| --- | --- |
| Save up | Add `dt` to `game.dropTimer` |
| Pay | Each time the timer holds at least `game.dropInterval`, take one interval off it and move the piece down one row |
| Keep the change | Whatever is left stays in the timer for the next frame |
| Long frames | One call can be worth several rows |

```js
const game = createGame(); // dropInterval is 500
update(game, 300);  // nothing moves yet.   dropTimer: 300
update(game, 300);  // the piece drops one. dropTimer: 100
```

`update` must not call `requestAnimationFrame` or look at a clock. Everything it needs is in its two arguments.

## Try it in play

Open **Lab** above the game. Choose **Normal**, press Play and pause just after one drop. Seek back to the frame before it. Use **Next frame** to find the instant a row is paid for. Try the same run at **Fast**. How much time is left after the move?

Open **Inspect**. Follow `piece.row` to the first step in the graph. Now switch to `dropTimer`. Why does one graph climb while the other keeps starting over? Try **Pin A**, then temporarily add twice as much time to the timer on each frame. Which graph will change first? **First split** finds the first mismatch in this field. **Earliest** follows the first one anywhere. Undo the change after the experiment.

**Keep an experiment.** Open **Trace**. The example gives `update` enough time for two drops and 35 ms left over. In **Edit example**, change the multiplier to `3`. Predict what should happen to the leftover. Choose **My examples**, give it a name and **Save copy**. After your next edit, come back and **Run all**. If a check fails, **Find failure** takes you to the moment it happened. These checks are just for you.

## Hints

### Where does the last timestamp live?
`frame` runs again and again, and each run needs a value from the run before. A variable declared inside `frame` is new every time. Where could you declare it so that it survives between frames, but still belongs to this one loop?

### The first frame
Before any frame has happened, what value could "the last timestamp" hold that means "there isn't one yet"? What should `dt` be when you see that value?

### My first dt is huge
If "last" starts at `0` and the first timestamp is `1000`, what does the subtraction give? Is that a real amount of time between two frames?

### The preview draws once and stops
`requestAnimationFrame` books a single call. Where in `frame` do you book the next one?

### The piece falls, but too fast or too slow
When the timer reaches 530 and a drop costs 500, what should the timer hold afterwards? What does yours hold?

### One long frame only drops one row
Is your check an `if` or a `while`? What should happen when the timer holds enough for three drops?

### Capping dt
`Math.min(a, b)` gives the smaller of two numbers. Which two numbers are you choosing between?
