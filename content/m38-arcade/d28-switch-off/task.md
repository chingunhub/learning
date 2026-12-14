---
title: "Drill: shut down a scene completely"
kind: forge
workspace: modes
env: node
summary: "Collect cleanup functions, remove input listeners and stop animation loops even if the scene ends inside a frame."
focus: ["src/lifetime.js"]
readonly: ["preview.js","probe.js"]
preview: preview.js
needs: ["m38/l28-switch-off"]
---

In `src/lifetime.js` return a fresh object with four methods from `lifetime(clock)`. The supplied clock has `requestAnimationFrame` and `cancelAnimationFrame`. Call them **on the clock object**.

- `own(finish)` registers a cleanup function. If the scene has already ended, run it immediately.
- `listen(target, type, fn)` registers an event listener and owns its removal. Ignore new listeners after the end.
- `frame(draw)` asks for a frame, passes its timestamp to `draw` and keeps doing so until the scene ends. Support multiple independent loops and cancel every pending ticket. If a callback already reached the browser, it must still see the closed flag. Don't start a new loop after the end.
- `end()` closes the scene once and runs its cleanups in reverse order. Ignore repeat calls, including calls from a cleanup. Catch each cleanup error separately and return an array of failures. A clean or repeated end returns `[]`.

In **Play**, start a real battle. Choose **Exit**. The little report should settle on zero workers, zero frame requests and zero listeners. Try a different game.

## Hints

### Which callbacks share a lifetime?

Keep `closed` and `stack` in the body of `lifetime`. Each of the four inner functions should be able to see them.

### Cancelling one loop leaves another

Use one mutable ticket variable inside **each call** to `frame`. Register one cleanup per loop.

### Closing during a frame starts it again

When a frame starts its ticket is spent. Clear it and check `closed` after drawing, or request the successor before calling `draw`.
