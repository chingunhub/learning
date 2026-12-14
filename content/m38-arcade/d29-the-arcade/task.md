---
title: "Drill: open your arcade"
kind: forge
workspace: modes
env: node
summary: "Bind nine games to one live menu, invalidate stale callbacks, clean up failed launches and return without a reload."
focus: ["src/router.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m38/l29-the-arcade"]
---

Complete `arcade(make, menu, games)` in `src/router.js`. The shell supplies the three ingredients. Your function controls the whole session.

- Start by calling `menu(scene, play)`. Obtain a fresh scene for **each visit** from `make()`.
- `play(id)` can open only a function stored directly under `games[id]`. Ignore a bad ID and leave the current room alone. Start a valid game with `games[id](scene, leave)`. Calling `leave()` returns to a fresh menu.
- Before each transition, clear the active reference and end the outgoing scene exactly once. Ignore requests from any old callback, including one fired during cleanup.
- Mount after assigning the new active reference. If mounting throws, end that scene and rethrow the original error.
- Return one stop function. Calling it ends the current scene without opening a replacement. It should be safe to call again. Old buttons cannot resurrect the arcade.

**Play** should open your full menu. Switch between Dig and Zone, then go from a running Royale to a Duel. Leave each with Menu. This time you should stay in the same page throughout.

## Hints

### Who owns the current screen?

Keep the active lifetime in a variable inside `arcade`. A transition always has one outgoing lifetime and one incoming one.

### An old button still changes screens

Wrap each callback in a closure over the new scene. Only proceed if that exact object is still active.

### A failed launch leaves a game running

A shared `stop` function can save the previous object, clear the active reference, then call `previous?.end()`. Use it again for a failed mount if that scene still owns the screen.
