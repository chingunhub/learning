---
title: 'Drill: handling settings'
kind: forge
workspace: blockfall
env: node
summary: Make an instant repeat and an instant soft drop work, and move the soft drop speed onto the game.
focus: ['src/game.js']
parts:
  - { title: "Store the settings", file: src/game.js, symbol: createGame }
  - { title: "Handle instant repeat", file: src/game.js, symbol: update }
  - { title: "Handle instant soft drop", file: src/game.js, symbol: update }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'preview.js']
preview: preview.js
needs: [m08/l17-handling, m07/l16-game-states]
---

One file, your `src/game.js`, and three small changes to `update` and `createGame`. When you're done, your game supports the handling fast players use: an ARR of `0` and a soft drop of `0`.

| Setting | Players call it | Your field | `0` means |
| --- | --- | --- | --- |
| Delay before a held direction runs | DAS | `game.repeatDelay` | (not changed in this drill) |
| Time per column while it runs | ARR | `game.repeatInterval` | Slide to the wall at once |
| Time per row while down is held | Soft drop speed | `game.softDropInterval` | Drop to the stack at once, without locking |

The preview has three presets, **Calm**, **Quick** and **Instant**, and shows the three numbers under the well. Try **Quick** first. Before trying **Instant**, take care of the zero case. Subtracting `0` never empties the timer. If the preview's loop guard stops your code, follow the line number it reports and check which branch runs with an interval of `0`.

## Your task

### 1. One new field in `createGame`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `softDropInterval` | `SOFT_DROP_INTERVAL` | While down is held, the time per row. `0` means instant |

### 2. An instant repeat, in `update`

The held-direction part of `update` gains a second branch.

| `game.repeatInterval` | What happens while a direction is held |
| --- | --- |
| Above `0` | Exactly what happens now |
| `0` | `dt` is still added to `game.moveTimer`. Once the timer has reached `game.repeatDelay`: the piece moves in the held direction until a move is refused, and `game.moveTimer` is set to `game.repeatDelay` |

Before the delay has been reached, nothing repeats, whatever the interval.

### 3. Soft drop reads the game, and can be instant, in `update`

| Situation | What happens |
| --- | --- |
| Down is held, `game.softDropInterval` is above `0` | A drop costs `game.softDropInterval` or `game.dropInterval`, whichever is smaller |
| Down is held, `game.softDropInterval` is `0`, and the piece is falling | The piece moves straight down to where it would rest, in that one update. `game.dropTimer` becomes `0` |
| Down is not held | As now |

An instant soft drop does **not** lock the piece. From the next update it is resting, and the lock delay runs as usual.

## Try it in play

In **Lab** record a long right press on **Quick**. Pin the old build before changing your repeat loop. After adding the zero case, play that recording again. The positive interval should still behave exactly as before.

## Hints

### Where does the new branch go?
You have a `while` loop that pays for repeats out of the timer. It works for any interval above zero. What could you put around it, so that it only runs in that case?

### "Until a move is refused"
What does `tryMove` return? Could a loop use that as its condition, with nothing at all in its body?

### The loop stops on Instant
Is there any path through `update` where the old loop can still run with an interval of `0`?

### The piece slides before the delay is up
In the instant branch, what has to be true of `game.moveTimer` before the slide happens?

### Why set the timer to the delay?
The key might be held for a minute. What would `game.moveTimer` be by then if nothing ever took time off it? Does it need to be any more than "the delay has passed"?

### How far is "straight down to where it would rest"?
You wrote a function in step 11 that gives exactly that number. And you have one that moves the piece by a number of rows.

### My instant soft drop locks the piece
Which function locks a piece? Is your new branch calling it? All the branch should do is move, and let the next update notice that the piece is resting.

### Soft drop ignores the preset buttons
The buttons change `game.softDropInterval`. Which name does your `update` read: that field, or the constant from `config.js`?
