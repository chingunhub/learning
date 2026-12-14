---
title: "Drill: make both sides play by the same clock"
kind: forge
workspace: modes
env: node
summary: "Reproduce a turn-order bug, resolve attacks in two passes and keep draws distinct from unfinished games."
focus: ["src/frame.js"]
parts:
  - { title: "Resolve and deliver", file: src/frame.js, symbol: frame }
  - { title: "Read the outcome", file: src/frame.js, symbol: verdict }
readonly: ["preview.js"]
preview: preview.js
needs: ["m25/l8-both-sides"]
---

Implement `frame` and `verdict` in `src/frame.js`. The preview lets two locks happen on one button press. Each turn is `{ from, to, note }`. `from` and `to` are indexes in `seats`. Each sender has at most one turn. A negative target means there is nobody to receive the attack.

### 1. Resolve and deliver

`frame(seats, turns, ms, resolve = settle)` works in two passes.

1. Take a copy of `turns` and sort it by ascending `from`. Call `resolve(seats[from], note, ms)` on each. Keep `from`, `to` and the returned `outgoing`, `cancelled` and `rise` fields.
2. For every result with a positive amount and a living target **other than the sender**, call `receive(target, sender.id, outgoing, ms)` and add the amount to `sender.stats.sent`. Add a `sent` field to each result with the number actually delivered, or zero.

Return the results in that same sorted order. A dead or absent target still leaves a real result with `sent: 0`. Don't change the turns or their notes.

### 2. Read the outcome

`verdict(seats)` returns `null` while at least two games are live, `{ winner: id }` for the lone survivor or `{ winner: null }` for a draw. The engine marks a seat out with `seat.game.over`.

## Try it in Play

**Lock both**. Each player should see the other one's whole attack. Reset and tick **Reverse**. This changes the input order. It must leave **both** receipts unchanged.

Advance 750 ms, then lock again. Can you explain the rise on each side?

## Hints

### The order changes when I sort

Use `[...turns].sort((a, b) => a.from - b.from)`. A plain sort would change the input array in place.

### Simultaneous attacks cancel each other

A `map` can perform the first pass. Finish that entire call before the first `receive`.

### No player survives the tick

Filter the living seats and inspect the length. A draw is a finished game, so keep it separate from null.
