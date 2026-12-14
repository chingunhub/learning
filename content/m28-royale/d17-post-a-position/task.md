---
title: "Drill: send a position to a Web Worker"
kind: forge
workspace: modes
env: node
summary: "Let a real worker plan a turn. Identify the exact seat and position before a reply can steer a piece."
focus: ["src/jobs.js"]
parts:
  - { title: "Send a position", file: src/jobs.js, symbol: request }
  - { title: "Choose a move", file: src/jobs.js, symbol: answer }
  - { title: "Check the reply", file: src/jobs.js, symbol: current }
  - { title: "Listen in the worker", file: src/jobs.js, symbol: listen }
readonly: ["preview.js","bench.js","src/planner.js","src/spawn.js","src/bench.css"]
preview: preview.js
needs: ["m28/l17-post-a-position"]
---

Finish the four functions in `src/jobs.js`. **Play** starts a real worker from `src/planner.js` when you send a job. No browser setup is needed to submit.

### 1. Send a position

`request(seat, ticket)` returns `{ id, version, face, ticket, view }`. Use `snapshot(seat)` for the view. Keep callbacks and the actual game out.

### 2. Choose a move

`answer(job)` runs `coach(view, face)` and returns `{ id, version, ticket, pick }`. A null decision must also make the return trip.

### 3. Check the reply

`current(seat, job, reply)` returns a boolean. Reject human, eliminated or already moving seats. All three IDs and versions must agree and the reply's ticket must match the job.

### 4. Listen in the worker

`listen(port)` installs `port.onmessage`. On each message pass `event.data` to `answer` and post exactly one reply.

Try an ordinary reply, then take over **and hand back** before a delayed reply arrives. The ID and driver look right again. The version tells another story.

## Hints

### The worker cannot read my job

`snapshot` already copies the grid and pose. You can check that the complete request survives `structuredClone(job)`.

### The same bot gets an old reply

Compare each link in the chain. `a === b === c` first produces a boolean, so use two comparisons joined by `&&`.

### I only receive the first message

Set `onmessage` to a function. It needs to run later, once for each delivery.
