---
title: "Drill: keep one live request per bot"
kind: forge
workspace: modes
env: node
summary: "Separate asking, dispatching and consuming results, even when replies arrive out of order."
focus: ["src/queue.js"]
parts:
  - { title: "Keep private state", file: src/queue.js, symbol: queue }
  - { title: "Ask for a move", file: src/queue.js, symbol: queue, cue: "function ask(" }
  - { title: "Dispatch the next job", file: src/queue.js, symbol: queue, cue: "function next(" }
  - { title: "Deliver the result", file: src/queue.js, symbol: queue, cue: "function finish(" }
readonly: ["preview.js"]
preview: preview.js
needs: ["m28/l18-the-queue"]
---

### 1. Keep private state

Build `queue()`. It returns `{ ask, next, finish }` with private state shared by those functions. There are no workers in this file yet.

### 2. Ask for a move

Ignore humans, eliminated seats and seats with an active program. If the exact seat object and version already have a slot, leave an unfinished job alone. If ready, remove the slot and return its `pick` (possibly null).

Otherwise replace the old slot, if any, at the **back**. Keep the seat, a `request` with a fresh increasing ticket and enough flags to know if it has been sent or answered. The first ticket is 1. Return `undefined` until there's a result.

### 3. Dispatch the next job

`next()` visits slots in insertion order. Discard invalid ones using `current(seat, job, job)`, skip already-sent jobs and mark the first eligible one sent. Return that job. Return `undefined` when idle.

### 4. Deliver the result

`finish(reply)` finds the sender's slot. Only accept a sent request with a current envelope and no previous answer. Store the pick, mark ready and return `true`. Return `false` otherwise, leaving other slots intact.

In **Play**, use **Add jobs**, **Send next** and **Deliver newest**. You decide when real replies are released.

## Hints

### Where do waiting jobs live?

One Map can be both the waiting line and the lookup table. Give each `queue()` its own Map and ticket counter.

### Old requests block new ones

You can loop over `for (const [id, slot] of slots)` while deleting expired entries. A ready entry has also been sent.

### An empty reply never counts as ready

Don't use `if (!reply.pick)`. An explicit null still changes the slot to ready.
