---
title: 'Drill: lock delay'
kind: forge
workspace: blockfall
env: node
summary: Give a resting piece a moment before it locks, let moves restart that moment, and cap how often.
focus: ['src/game.js']
parts:
  - { title: "Start the lock clock", file: src/game.js, symbol: createGame }
  - { title: "Run two clocks", file: src/game.js, symbol: update }
  - { title: "Clear the timer on spawn", file: src/game.js, symbol: landPiece }
  - { title: "Reset on a successful move", file: src/game.js, symbol: tryMove }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m05/l11-lock-delay, m05/l10-where-it-lands]
---

Everything in this drill happens in one file, your `src/game.js`. You'll add a second clock to `update`, and a small budget that `tryMove` and `tryRotate` spend.

```viz-flow
{
  colWidth: 210,
  rowHeight: 110,
  nodes: [
    { id: 'fall', label: 'Falling', sub: 'the drop timer runs', col: 0, row: 0, color: '#5aa9e6' },
    { id: 'rest', label: 'Resting', sub: 'the lock timer runs', col: 1, row: 0, color: '#f2a65a' },
    { id: 'lock', label: 'landPiece', sub: 'next piece', col: 2, row: 0, color: '#7bd389' },
  ],
  edges: [
    { from: 'fall', to: 'rest', label: 'touches down' },
    { from: 'rest', to: 'fall', label: 'slides off', dashed: true },
    { from: 'rest', to: 'lock', label: 'timer full' },
  ],
  steps: [
    { focus: ['fall'], caption: 'While there is room below the piece, `update` does what it does now, with one difference: a refused drop **doesn\'t** land the piece.' },
    { focus: ['fall>rest', 'rest'], caption: 'While the piece is resting, `update` adds `dt` to `game.lockTimer` and leaves gravity alone.' },
    { focus: ['rest>lock', 'lock'], caption: 'When `game.lockTimer` reaches `game.lockDelay`, the piece lands.' },
    { focus: ['rest>fall', 'fall'], caption: 'A move or turn that works restarts the wait, up to `MAX_LOCK_RESETS` times per piece.' },
  ],
}
```

Under the well, the preview shows the lock timer filling up and the resets the piece has used. Try the **Fast** button: gravity becomes brutal, and lock delay is the only reason you can still place a piece. A hard drop still locks at once.

`src/config.js` has two new values: `LOCK_DELAY` and `MAX_LOCK_RESETS`.

## Your task

### 1. Three new fields in `createGame`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `lockTimer` | `0` | Milliseconds the piece in play has been resting |
| `lockResets` | `0` | How many times this piece has restarted its wait |
| `lockDelay` | `LOCK_DELAY` | Milliseconds a resting piece waits before it locks |

### 2. Two clocks in `update`

A piece is **resting** when it can't move down: its drop distance is `0`. Check that at the start of each `update`, after the game-over check.

| At the start of `update`, the piece is… | What `update` does |
| --- | --- |
| Resting | Adds `dt` to `game.lockTimer`, and sets `game.dropTimer` to `0`. If `game.lockTimer` has reached `game.lockDelay`, it lands the piece. No gravity this frame |
| Falling | Sets `game.lockTimer` to `0`. Then gravity as before, except that a refused drop does **not** land the piece: the drop loop just stops |

### 3. A new piece starts fresh

Whenever a new piece comes into play, after a landing or after a hold:

| Field | Becomes |
| --- | --- |
| `game.lockTimer` | `0` |
| `game.lockResets` | `0` |

### 4. Moving restarts the wait, in `tryMove` and `tryRotate`

After a move or a turn that **worked**:

| If… | Then |
| --- | --- |
| `game.lockTimer` is above `0`, and `game.lockResets` is below `MAX_LOCK_RESETS` | `game.lockTimer` becomes `0`, and `game.lockResets` goes up by one |
| Otherwise | Neither field changes |

A move or turn that was refused changes nothing, as before. Both functions need the same few lines: a small function of your own, called from both, keeps them in step.

```js
// A T resting on the floor, lockDelay 500:
update(game, 300);    // lockTimer 300
tryMove(game, 0, -1); // it works: lockTimer 0, lockResets 1
update(game, 300);    // lockTimer 300. Not locked yet.
update(game, 300);    // lockTimer 600: the piece lands
```

## Try it in play

Switch to **Fast**. Use **Lab** to stop just before a grounded piece locks. Move it once. Did the timer restart? Try pushing into a wall on a later attempt. A refused move buys no time.

## Hints

### How do I know the piece is resting?
You wrote a function in the last drill that says how far the piece can fall. What does it return for a piece that can't fall at all?

### The shape of update
The lesson gave it in words: one `if` with two branches, the first for resting and the second for falling. Which of your existing lines belong in the second branch?

### The piece still locks the instant it lands
Search `update` for `landPiece`. How many places call it? There should be one, and it should depend on the lock timer, not on a refused drop.

### What does the drop loop do when a drop is refused?
The piece has touched down, so there's no point trying the rest of this frame's drops. What statement leaves a loop early?

### The piece hovers above the stack before falling the last row
While the piece rests, time shouldn't pile up in the drop timer. What does the brief say `game.dropTimer` is while resting?

### Where does the reset go?
`tryMove` and `tryRotate` each have one line where they know the move worked. What two conditions does the brief put on restarting the wait?

### The piece never locks if I keep moving it
Is `lockResets` going up each time the wait restarts? Is it compared with `MAX_LOCK_RESETS` before the timer is cleared?

### The second piece has no resets left
Where does a new piece come into play in your code? There may be more than one place. Do all of them put both fields back to `0`?
