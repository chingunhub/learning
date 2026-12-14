---
title: "Drill: release the next piece"
kind: forge
workspace: studio
env: node
summary: "Walk the two short landing states without borrowing any time from the new piece."
focus: ["src/resolve.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m17/l2-let-go"]
---

Build `release(game)` in `src/resolve.js`. It runs **immediately after each input and each update**. At most one piece has landed since the last call. Both delays have already been set to zero.

## Your task

Return `null` when `gameState(game)` isn't `'clearing'` or `'entering'`. This includes a paused game. Leave its state and notes alone.

1. Save the disappearing cells with `takeCells` from your last drill.
2. If the state is `'clearing'`, call `update(game, 0)`.
3. Ask for the state again. If it is `'entering'`, call `update(game, 0)`.
4. Take the first note from `takeEvents(game)`. Return a **new** object with all its fields and your `cells`. If there's no note, return `null`.

A clear may finish with `game.over` true. Still deliver its final note. Never run an ordinary playing update to force a transition.

Use **Four** and **Drop**, then an arrow. Compare with **Old timing**. Try an empty turn too. A landing with `rows: 0` still leaves a note.

## Hints

### The game changes while paused

Check the state before doing any work. The actual game might be paused with a half-finished clear inside it.

### The next piece is still waiting

The second `if` needs a fresh call to `gameState`. Stored strings do not update when you change an object.

### The same event fires twice

`const [note] = takeEvents(game)` reads the first event and drains the queue. Use `{ ...note, cells }` only if a note arrived.
