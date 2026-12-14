---
title: "Drill: schedule one retry at a time"
kind: forge
workspace: multiplayer
env: node
summary: "Bring a window back automatically after a dropped link. Space out failed attempts and make callbacks from an earlier connection harmless."
focus: ["src/retry.js"]
parts:
  - { title: "Schedule a retry", file: src/retry.js, symbol: retries, cue: "function retry(" }
  - { title: "Cancel pending work", file: src/retry.js, symbol: retries, cue: "function reset(" }
readonly: ["preview.js","court.js"]
preview: preview.js
needs: ["m34/l17-try-once"]
---

Implement `retries(later, cancel, open)`. The caller supplies functions in the shape of `setTimeout(callback, milliseconds)`, `clearTimeout(handle)` and a no-argument `open`. This lets us test time without waiting.

### 1. Schedule a retry

`retry()` schedules at most one pending timer. Return false if one already exists. Otherwise return the scheduled delay. Use 250, 500, 1000, 2000 ms, then keep using 2000. Each scheduled attempt advances the count once.

When a live callback runs, clear the pending slot **before** calling `open()`. A callback that has been reset, replaced or already used must have no effect.

### 2. Cancel pending work

`reset()` invalidates older callbacks, cancels any pending timer, empties the slot and resets the count. `0` is a valid timer handle. Only `null` means none.

Use a generation number as well as cancellation. In the preview, refuse two attempts and see whether you can still return before the deadline.

## Hints

### The delay list runs out

Use `Math.min(count, delays.length - 1)` to keep the index in range. A duplicate request while waiting costs nothing.

### An old timer starts a new connection

Each callback captures a fresh tag. Before reading or writing the shared job, compare that tag to the current generation.

### A failed attempt cannot retry

Clear `job` just before calling open so a synchronous test failure can schedule another attempt. Reset should invalidate even a callback that has already been handed to the test.
