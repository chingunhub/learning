---
title: "Drill: match two waiting players"
kind: forge
workspace: multiplayer
env: node
summary: "Keep a queue for public and private matches. Find the earliest compatible player without letting a second join steal a seat."
focus: ["src/queue.js"]
parts:
  - { title: "Leave the queue", file: src/queue.js, symbol: withdraw }
  - { title: "Match or wait", file: src/queue.js, symbol: enter }
readonly: ["preview.js","court.js","tiny.js","waiting.js","waiting.css","seatBench.js"]
preview: preview.js
needs: ["m32/l5-queue"]
---

Build two pure functions in `src/queue.js`. Each player has `{ id, name, code }` and may carry additional fields.

### 1. Leave the queue

`withdraw(line, id)` returns the waiting players except the one with this ID. Preserve order.

### 2. Match or wait

- `enter(line, player, compatible = () => true)` returns `{ line, pair }`. If the ID is already waiting, keep the line unchanged and return `pair:null`.
- Find the **first** waiting player with an identical code for whom `compatible(waiting, player)` is true. A blank code only matches another blank code.
- Remove that player and return `pair:[waiting, player]`. If none matched, append this arrival to the line and return `pair:null`.

Don't change the original line or discard player fields. In the preview you can test one pair at a time. Disconnecting should take your name out of the waiting line.

## Hints

### One cancellation empties the queue

Use `filter` to build a new list without changing the source. Make your own little three-person line before wiring it to a socket.

### A player gets matched with themselves

Check for the arriving ID with `some` before looking for a match. A second click shouldn't pair you with yourself.

### Who has waited the longest?

`find` keeps the first matching object. Call `withdraw` with its id when you make a pair.
