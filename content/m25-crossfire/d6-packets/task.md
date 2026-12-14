---
title: "Drill: cancel and collect queued rows"
kind: forge
workspace: modes
env: node
summary: "Split a packet without losing the hole, its sender or its arrival time. Cap a rise while preserving order."
focus: ["src/packets.js"]
parts:
  - { title: "Count incoming rows", file: src/packets.js, symbol: waiting }
  - { title: "Cancel from the front", file: src/packets.js, symbol: cancel }
  - { title: "Collect due rows", file: src/packets.js, symbol: collect }
readonly: ["preview.js"]
preview: preview.js
needs: ["m25/l6-packets"]
---

Finish the three functions in `src/packets.js`. Packets are `{ from, lines, gap, at }` in arrival order. `at` is a time in milliseconds. Counts are nonnegative integers and packets always start with at least one row.

### 1. Count incoming rows

`waiting(queue)` returns the total number of lines, including packets still in flight.

### 2. Cancel from the front

`cancel(queue, power)` spends power on packets from the front. Return `{ pending, outgoing, cancelled }`. `pending` contains what survived. `outgoing` is unused power and `cancelled` is how many rows it paid for. Don't check arrival times here.

### 3. Collect due rows

`collect(queue, ms, cap = 6)` takes up to `cap` rows whose `at <= ms`, starting at the front. Return `{ pending, holes }`. `holes` contains one gap number for every row that will rise, in order.

In both operations, remove empty packets and make a fresh copy of **every** surviving packet. Neither the input list nor its objects may change.

## Try it in Play

Six rows start in flight. Lock the **T double** before advancing time. Which hole survived? Now add 750 ms and lock a quiet piece. Orange packets are ready to rise. The number after @ is a gap column.

## Hints

### A packet carries more than one row

Use a running total for `waiting`. Counting packets wouldn't tell you the number of lines.

### I can only cancel whole packets

`const used = Math.min(packet.lines, remaining)` works for a partial and a complete cancellation.

### Delivering one packet changes another run

For delivery, work on `queue.map(p => ({ ...p }))`. Decrement the first packet and shift it off only when empty.
