---
title: "Drill: acknowledge a key exactly once"
kind: forge
workspace: multiplayer
env: node
summary: "Track the difference between receiving a command and applying it. Keep a hard drop across a gravity lock without applying it twice."
focus: ["src/inbox.js"]
parts:
  - { title: "Accept an input", file: src/inbox.js, symbol: accept }
  - { title: "Supply one key", file: src/inbox.js, symbol: supply }
  - { title: "Confirm it was played", file: src/inbox.js, symbol: confirm }
readonly: ["preview.js","court.js"]
preview: preview.js
needs: ["m32/l8-acks"]
---

Work in `src/inbox.js`. Each seat gets a separate mailbox for each round.

The supplied `inbox(round)` creates `{ round, last:0, ack:0, queued:[] }`.

### 1. Accept an input

`accept(box, command)` accepts a decoded input only for the same round, with `seq === box.last + 1` and space for it in a twelve-entry queue. Append a copy of `{ seq, key }`, update `last` and return true. A rejection returns false and changes nothing.

### 2. Supply one key

`supply(box, seat)` runs before a tick. Return the oldest key **without removing it**, or `undefined` if no key is waiting or `seat.commandQueue` already has a key.

### 3. Confirm it was played

`confirm(box, seat)` runs after the tick. If there is a waiting command and the game buffer is empty, remove the oldest command and copy its sequence number to `ack`.

In Play press **Drop A** twice before ticking. Try **Repeat #2**. Advance the clock one tick at a time and compare the acknowledgement with the queue length.

## Hints

### Is this a duplicate or a gap?

A duplicate has a sequence number you've already accepted. A gap has a sequence number larger than the very next one. One comparison rejects both.

### Is the engine ready for an input?

`box.queued[0]?.key` lets you look at an empty queue safely. Check the engine buffer before you return the value.

### The server acknowledges an automatic lock

Use `shift` only in confirm. An automatic lock leaves the engine buffer nonempty, so confirm should do nothing then.
