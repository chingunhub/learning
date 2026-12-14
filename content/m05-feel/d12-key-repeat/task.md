---
title: 'Drill: your own key repeat'
kind: forge
workspace: blockfall
env: node
summary: Remember which keys are held, repeat sideways moves on your own timer, and make the down key speed gravity up.
focus: ['src/input.js', 'src/game.js']
parts:
  - { title: "Remember held keys", file: src/game.js, symbol: createGame }
  - { title: "Start a direction", file: src/input.js, symbol: handleKey }
  - { title: "Stop a direction", file: src/input.js, symbol: releaseKey }
  - { title: "Repeat the shift", file: src/game.js, symbol: update }
  - { title: "Change soft drop speed", file: src/game.js, symbol: update }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m05/l12-held-keys, m05/l11-lock-delay]
---

From this drill on, the preview throws away the keyboard's own repeats. It tells your code two things only: a key **went down**, and a key **came up**. Everything that happens in between is yours.

```viz-flow
{
  colWidth: 200,
  rowHeight: 96,
  nodes: [
    { id: 'down', label: 'handleKey', sub: 'a key went down', col: 0, row: 0, color: '#b388eb' },
    { id: 'up', label: 'releaseKey', sub: 'a key came up', col: 0, row: 1, color: '#b388eb' },
    { id: 'state', label: 'the game', sub: 'moveDir, softDrop', col: 1, row: 0, color: '#f2a65a' },
    { id: 'update', label: 'update', sub: 'repeats, with dt', col: 2, row: 0, color: '#5aa9e6' },
  ],
  edges: [
    { from: 'down', to: 'state', label: 'held' },
    { from: 'up', to: 'state', label: 'let go' },
    { from: 'state', to: 'update', label: 'what is held' },
  ],
  steps: [
    { focus: ['state'], caption: '**1.** The game remembers a held direction, a timer for it, and whether down is held.' },
    { focus: ['down', 'down>state', 'state'], caption: '**2.** `handleKey` does the move for the press, as before, and now also records what is held.' },
    { focus: ['up', 'up>state', 'state'], caption: '**3.** `releaseKey(game, key)` is new: it records that a key was let go.' },
    { focus: ['state>update', 'update'], caption: '**4.** `update` turns "held for `dt` more milliseconds" into sideways moves, and into faster gravity.' },
  ],
}
```

Under the well, the preview shows what your game thinks is held. Its **Sluggish**, **Normal** and **Snappy** buttons change `game.repeatDelay` and `game.repeatInterval`, so you can feel the difference those two numbers make.

`src/config.js` has three new values: `REPEAT_DELAY`, `REPEAT_INTERVAL` and `SOFT_DROP_INTERVAL`.

## Your task

### 1. Five new fields in `createGame`, in `src/game.js`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `moveDir` | `0` | The held direction: `-1` left, `1` right, `0` none |
| `moveTimer` | `0` | Milliseconds saved up towards the next sideways repeat |
| `softDrop` | `false` | `true` while the down key is held |
| `repeatDelay` | `REPEAT_DELAY` | How long a direction is held before the piece starts to run |
| `repeatInterval` | `REPEAT_INTERVAL` | While it runs, the time per column |

### 2. `handleKey` records what's held, in `src/input.js`

Each of these keys still does what it did. The second column is new.

| `key` | Still does | Now also |
| --- | --- | --- |
| `'ArrowLeft'` | One column left | `game.moveDir` becomes `-1`, and `game.moveTimer` becomes `0` |
| `'ArrowRight'` | One column right | `game.moveDir` becomes `1`, and `game.moveTimer` becomes `0` |
| `'ArrowDown'` | One row down | If `game.softDrop` was `false`, `game.dropTimer` becomes `0`. Then `game.softDrop` becomes `true` |

The direction and the timer are set whether or not the first move worked: a piece held against a wall should set off as soon as there's room.

### 3. `releaseKey(game, key)` in `src/input.js`

Add it and export it.

| `key` | What happens |
| --- | --- |
| `'ArrowLeft'` | If `game.moveDir` is `-1`, it becomes `0`. Otherwise nothing |
| `'ArrowRight'` | If `game.moveDir` is `1`, it becomes `0`. Otherwise nothing |
| `'ArrowDown'` | `game.softDrop` becomes `false` |
| Anything else | Nothing |

### 4. `update` repeats the held direction, in `src/game.js`

Do this after the game-over check and before the rest of `update`.

| Rule | Details |
| --- | --- |
| `game.moveDir` is `0` | Nothing to do |
| A direction is held | Add `dt` to `game.moveTimer` |
| Each time `game.moveTimer` has reached `game.repeatDelay` | Take `game.repeatInterval` off it, and try to move one column in the held direction |
| A long frame | Can be worth several repeats |

```js
// repeatDelay 170, repeatInterval 50. Left has just been pressed: one move, timer 0.
update(game, 160); // timer 160. No repeat yet
update(game, 10);  // timer 170: a repeat. Timer 120
update(game, 50);  // timer 170: another. Timer 120
```

### 5. Soft drop: gravity costs less while down is held, in `update`

| `game.softDrop` | One drop costs |
| --- | --- |
| `false` | `game.dropInterval`, as before |
| `true` | `SOFT_DROP_INTERVAL` or `game.dropInterval`, whichever is **smaller** |

Nothing else about gravity changes. The lock delay is untouched: holding down doesn't make a resting piece lock any sooner.

## Try it in play

Record a press in **Lab** with the key held across several steps. Play the same recording at ¼×. Count moves in game time, including the tap. Slow playback should make them easier to see without changing the final column. In **Inspect**, watch `piece.col`. Use the arrows by the graph to jump between steps. How many frames pass before the first repeat? How many before the next one?

## Hints

### What does handleKey need to add?
Left and right each gain two assignments, and down gains one. Left and right do the same thing with a different number: could one small function serve both?

### Which keys does releaseKey care about?
Three. For two of them there's a condition. What did the lesson's "last key wins" table say about letting go of a key that isn't the held direction?

### Where does the repeat loop go?
It's the drop timer's loop with different names. Which timer does it add to, what does it compare with, and what does it take off each time round?

### The piece runs at the delay's speed, not the interval's
Look at what you subtract inside the loop. Is it the delay or the interval? The lesson's table followed the timer through four frames.

### Which way does the repeat move?
`game.moveDir` is `-1` or `1`. What does `tryMove` want as its last argument?

### A tap moves the piece twice
When a direction key goes down, what should `game.moveTimer` be? If it kept an old value from the last time a key was held, how soon would the first repeat come?

### Choosing the drop price
`Math.min(a, b)` gives the smaller of two numbers. Work out the price once, before the drop loop, and use it in both places where the loop used `game.dropInterval`.

### The piece jumps several rows when I press down
How much time can `game.dropTimer` be holding at the moment down is pressed? At the soft drop price, how many rows does that buy on the next frame? And a held key sends `keydown` over and over: should every one of those empty the timer, or only the first?

### Soft drop makes a fast game slower
If the game's own interval is already 20 ms, what should a drop cost while down is held? Which of the two numbers is that?
