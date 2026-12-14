---
title: 'Drill: the entry delay, and keys that wait'
kind: forge
workspace: blockfall
env: node
summary: Hold each new piece at the top for a moment, and remember the turn, hold and arrow keys pressed while it waits.
focus: ['src/game.js', 'src/input.js']
parts:
  - { title: "Track the wait and buffer", file: src/game.js, symbol: createGame }
  - { title: "Name the entry state", file: src/game.js, symbol: gameState }
  - { title: "Delay the next spawn", file: src/game.js, symbol: landPiece }
  - { title: "Charge during the wait", file: src/game.js, symbol: update }
  - { title: "Pause between pieces", file: src/game.js, symbol: togglePause }
  - { title: "Remember early taps", file: src/input.js, symbol: handleKey }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'preview.js']
preview: preview.js
needs: [m08/l21-between-pieces, m08/l20-bigger-rewards]
---

Two things, and the second exists because of the first. Each new piece waits a moment before it's in play. And nothing the player presses during that wait, or during the beat from step 20, is thrown away.

```viz-flow
{
  colWidth: 185,
  rowHeight: 100,
  nodes: [
    { id: 'finish', label: 'a landing ends', sub: 'the next piece is placed', col: 0, row: 0, color: '#5aa9e6' },
    { id: 'enter', label: "'entering'", sub: 'entryTimer counts up', col: 1, row: 0, color: '#b388eb' },
    { id: 'keys', label: 'handleKey', sub: 'buffers, moves nothing', col: 1, row: 1, color: '#f2a65a' },
    { id: 'play', label: "'playing'", sub: 'the buffer is used', col: 2, row: 0, color: '#7bd389' },
  ],
  edges: [
    { from: 'finish', to: 'enter', label: 'entryTimer = 0' },
    { from: 'keys', to: 'enter', label: 'game.buffer' },
    { from: 'enter', to: 'play', label: 'entryDelay has passed' },
  ],
  steps: [
    { focus: ['finish', 'finish>enter', 'enter'], caption: '**1.** When a landing finishes, the next piece is placed at the top as now, and `game.entryTimer` becomes `0`. The state is `\'entering\'`.' },
    { focus: ['keys', 'keys>enter'], caption: '**2.** Keys pressed between pieces are remembered: turns and holds in `game.buffer`, arrows in the held-key fields.' },
    { focus: ['enter>play', 'play'], caption: '**3.** When the timer reaches `game.entryDelay`, the piece is in play. A buffered hold happens, then a buffered turn, and the buffer is emptied.' },
  ],
}
```

The preview hides the waiting piece until it enters. Its **Long** button stretches the delay to 600 ms: press a turn key or **C** while you wait, and watch the piece arrive already turned or swapped. Under the well it shows what's waiting in the buffer.

`src/config.js` has one new value: `ENTRY_DELAY`.

## Your task

### 1. Three new fields in `createGame`, in `src/game.js`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `entryTimer` | `null` | During the entry delay: milliseconds so far. Otherwise `null` |
| `entryDelay` | `ENTRY_DELAY` | How long a new piece waits before it's in play |
| `buffer` | `{ turn: 0, hold: false }` | What the player asked for between pieces |

### 2. A sixth state in `gameState`

| Check, in this order | The state is |
| --- | --- |
| over, not started, paused, clearing | As now |
| `game.entryTimer` is not `null` | `'entering'` |
| Otherwise | `'playing'` |

### 3. A landing ends with the entry delay

At the very end of the second half of a landing, after the next piece has been placed: `game.entryTimer` becomes `0`.

Only a landing starts the delay. The first piece of a game, and a piece that comes from a **hold**, are in play at once.

### 4. `update` runs the delay, and charges a held direction

| The state is… | `update` does |
| --- | --- |
| `'entering'` | Adds `dt` to `game.entryTimer`. When it has reached `game.entryDelay`: the piece enters (below). Nothing else: no gravity, no lock timer |
| `'clearing'` | As now |
| `'clearing'` or `'entering'`, and a direction is held | Also adds `dt` to `game.moveTimer`, but never takes it above `game.repeatDelay` |

**Entering**, in this order:

| Step | Details |
| --- | --- |
| 1 | `game.entryTimer` becomes `null` |
| 2 | The buffer is read, and reset to `{ turn: 0, hold: false }` |
| 3 | If a hold was buffered: `holdPiece(game)` |
| 4 | If a turn was buffered: `tryRotate(game, turn)` |

### 5. `togglePause` works between pieces

It pauses from `'playing'`, `'clearing'` and `'entering'`. It still resumes only from `'paused'`.

### 6. `handleKey` remembers keys pressed between pieces, in `src/input.js`

Enter and the pause keys work as now. After them, when the state is `'clearing'` or `'entering'`:

| `key` | What happens |
| --- | --- |
| `'ArrowLeft'`, `'ArrowRight'` | `game.moveDir` and `game.moveTimer` are set as usual. Nothing moves |
| `'ArrowDown'` | `game.softDrop` becomes `true`. Nothing moves |
| `'ArrowUp'`, `'x'` | `game.buffer.turn` becomes `1` |
| `'z'` | `game.buffer.turn` becomes `-1` |
| `'a'` | `game.buffer.turn` becomes `2` |
| `'c'`, `'Shift'` | `game.buffer.hold` becomes `true` |
| Anything else, the space bar included | Nothing |

While the state is `'playing'`, every key does what it does now.

## Try it in play

In **Lab**, choose **Long**, enable **Auto finish** and pick **Quad**. During the pause press C, X and Z. Advance to entry. Did the last turn land on the piece that came from hold? Replace that recording from the moment just before Z. In **Inspect**, follow `buffer.turn` across the gap. Use **Inputs → Save inputs** to try the same timing when you come back. This records the controls in your browser. Save a code version separately if you want the same build too.

While a clear is still on screen, open **Inspect → Try a move**. Choose **Press one key**, then **Up**. Use **Trace move** to find the write to `buffer.turn`. Compare that call with one just after a new piece enters. Which object should change this time?

## Hints

### Where does the delay start?
Find the end of the function that finishes a landing. What's the last thing it does now? The new line goes after it.

### The first piece of a game never comes into play
What does `createGame` set `entryTimer` to? Which value means "not entering"?

### A piece from the hold pocket waits as well
Where did you put `game.entryTimer = 0`? If it's inside the function that places a new piece, every new piece gets it. Which one place should have it?

### The piece falls during the delay
In `update`, does the entering branch end with `return`?

### The same turn is applied to every piece
After the buffer is used, what's left in it? Read it into local variables, reset it, and then act on the variables.

### Which comes first, hold or turn?
The lesson asked what "hold, and turn" means to the player. Which piece should end up turned?

### The piece leaps sideways when it enters
While it waited, how high did `game.moveTimer` get? What does the brief say it must never go above between pieces, and which `Math` function picks the smaller of two numbers?

### Keys between pieces
You need a second gate in `handleKey`, above the one that turns keys away. For two of the states it should hand the key to a small function of its own, and then stop. That function looks a lot like `handleKey` with every call to `tryMove`, `tryRotate` and `holdPiece` replaced by a line that remembers.

### P does nothing during the flash
Which states does `togglePause` pause from?
