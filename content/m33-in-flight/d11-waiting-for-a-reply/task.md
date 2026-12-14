---
title: "Drill: keep the last unplayed key"
kind: forge
workspace: multiplayer
env: node
summary: "Give the browser a small outgoing queue. Stop at the server’s capacity, keep keys for prediction and retire them only after the game catches up."
focus: ["src/uplink.js"]
parts:
  - { title: "Queue a key", file: src/uplink.js, symbol: uplink, cue: "function press(" }
  - { title: "Retire played keys", file: src/uplink.js, symbol: uplink, cue: "function update(" }
  - { title: "Send and retry", file: src/uplink.js, symbol: uplink, cue: "function flush(" }
readonly: ["preview.js","court.js"]
preview: preview.js
needs: ["m33/l11-waiting-for-a-reply"]
---

Finish `uplink(round, start = 0)`. The preview creates one for each new live round. `start` is the last sequence already known when we start sending.

### 1. Queue a key

`press(key)` accepts only a key from `keys`. With fewer than 64 unplayed keys, add `{ kind:'input', round, seq, key }` with the next sequence after `serial` and return true. Invalid or full returns false and costs no sequence.

### 2. Retire played keys

`update(packet)` handles a server picture. Ignore a different round. Accept only safe integer `ack` and `last` that move neither number backwards and satisfy `ack <= last <= serial`. Update both at once. Remove the played prefix, through `ack`.

### 3. Send and retry

`flush(now, send)` walks the queue in order to `ack + 12` inclusive. Skip received keys. Skip keys sent less than 800 ms ago. Call `send` with just the four wire fields. A false result ends this flush. On success save `now` on the local command as `at`.

Keep `pending()` as a fresh list of the unplayed **key strings**, oldest first. It includes received keys and the ones that have yet to fit.

Run a public duel with Network open. Try releasing a held key while the connection has a long delay.

## Hints

### Where do the counters start?

Treat `start` like a bookmark shared by all three counters. Only `press` changes `serial`.

### A bad acknowledgment changes the queue

Check all the guards before changing a single number. `queue[0]` is always the oldest command and `shift()` removes it.

### Local timing data leaves the browser

Use `command.at !== undefined` before subtracting a timestamp. Destructure the four fields you can send into a fresh object to leave `at` behind.
