---
title: "Drill: settle a lock under pressure"
kind: forge
workspace: modes
env: node
summary: "Give each player private randomness, deliver attacks in clumps and raise the floor only at a safe boundary."
focus: ["src/settle.js"]
parts:
  - { title: "Set up a player", file: src/settle.js, symbol: player }
  - { title: "Accept an attack", file: src/settle.js, symbol: receive }
  - { title: "Resolve the lock", file: src/settle.js, symbol: settle }
readonly: ["preview.js"]
preview: preview.js
needs: ["m25/l7-settle"]
---

In `src/settle.js` connect the functions from the previous drills. This time mutate the seat you're handed.

### 1. Set up a player

`player(id, seed)` returns `{ id, game, pending, random, gap, stats }`. Create `game` with `field(seed)`, start with an empty queue, and use `createRandom(seed + 709)` for holes. The previous `gap` is null. Set `generated`, `cancelled`, `sent` and `taken` in `stats` to zero.

### 2. Accept an attack

`receive(target, from, lines, ms)` appends packets of at most five rows each. Fill each packet before beginning another. Give each one `at: ms + 750`, the supplied sender and a fresh gap from `gaps(1, target.random, target.gap)`. Save that gap for the next packet. Zero sends nothing.

### 3. Resolve the lock

`settle(seat, note, ms, amount = power(note).total, shelter = false)` first calls `cancel` and installs the surviving queue. Add `amount` to generated and the actual number cancelled to cancelled.

Only on a **real lock with zero rows**, with no shelter and no top-out, call `collect` using the default cap. Replace the queue. Pass any new holes through `raise`, then call `install(seat.game, change)`. The supplied adapter checks overflow and makes one rescue attempt for a blocked spawn.

Add the number of risen rows to taken. Return `{ outgoing, cancelled, rise }` with numeric counts. Leave sent alone. We'll know what actually arrived at a target in the next drill. A null note can pay for incoming rows using an explicit amount, but can never trigger a rise.

## Try it in Play

Select **Quiet** and advance 750 ms, then lock. Reset, change to **Single**, advance 750 ms and lock. No attack is required to buy another turn.

## Hints

### Two players share incoming lines

Use a new queue and stats object for every call. `gaps` returns an array, even when you ask for just one gap.

### A sheltered player cannot defend

Save the cancellation result before checking shelter. Banked and delayed attacks can still defend a player.

### The new floor covers the piece

`install` takes the whole result from `raise`, including its overflow flag. Skip it if no holes are due.
