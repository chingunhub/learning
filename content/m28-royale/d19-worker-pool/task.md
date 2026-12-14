---
title: "Drill: share a pool of workers"
kind: forge
workspace: modes
env: node
summary: "Measure the cost of running the same searches on the main thread and in a small worker pool. Stop every worker on exit or failure."
focus: ["src/pool.js"]
parts:
  - { title: "Limit the workers", file: src/pool.js, symbol: poolSize }
  - { title: "Create the lanes", file: src/pool.js, symbol: createPool, cue: "Spawn the workers" }
  - { title: "Ask for a decision", file: src/pool.js, symbol: createPool, cue: "function ask(" }
  - { title: "Fill empty lanes", file: src/pool.js, symbol: createPool, cue: "function pump(" }
  - { title: "Close the pool", file: src/pool.js, symbol: createPool, cue: "function stop(" }
  - { title: "Report a failure", file: src/pool.js, symbol: createPool, cue: "function abort(" }
readonly: ["preview.js"]
preview: preview.js
needs: ["m28/l19-worker-pool"]
---

Write `poolSize(cores)` and `createPool(count, spawn, failed)`. The supplied `spawn()` returns a Worker. Tests give you objects with that same interface so they can control the exact order of replies.

### 1. Limit the workers

In `poolSize`, return 1 for a missing or non-finite hint. Otherwise floor the hint, subtract one and clamp to 1…4.

### 2. Create the lanes

In `createPool`, create one `queue()` and `count` lanes. Keep the worker and current job together. The caller provides a valid integer count.

### 3. Ask for a decision

Return `{ ask, stop }`. When running, `ask(seat)` calls the queue's `ask`, fills free lanes, then returns the pick.

### 4. Fill empty lanes

Use `pump()` whenever there is work to distribute. Stop filling when `next()` has nothing to dispatch. Record each job **before** calling `worker.postMessage(job)`.

Each worker's `onmessage` receives `{ data }`. Ignore replies to an empty lane or a different ticket. Otherwise call `finish(data)`, free the lane even if the reply was stale, and fill free lanes again.

### 5. Close the pool

`stop()` terminates every created worker once. Ignore further asks and deliveries.

### 6. Report a failure

Use `abort(error)` on `onerror`, `onmessageerror` or a synchronous exception while spawning or sending. Stop the group and call `failed(error)` once.

Try all four worker counts in **Play**. Keep the tab in front. Which result would you prefer while playing at speed?

In **Trace**, a check asks whether every size is safe. A function that always returns `1` would pass it. Under **Edit example**, add a specific check for a machine with four cores. Save it in **My examples** and try both kinds of checks after changing the sizing rule.

## Hints

### The pool shuts down twice

Put all shared state inside `createPool`. A `let stopped = false` flag lets both `stop` and the failure handler be safe to call twice.

### All workers respond in one lane

A closure over a new `const lane` inside a loop lets each callback find its own current job. Keep the lane in the array before setting up its handlers.

### A stale reply frees a busy lane

Compare `data.ticket` with the ticket running **in this lane** before passing the response to the queue. Only the queue knows whether that job still matches a seat.
