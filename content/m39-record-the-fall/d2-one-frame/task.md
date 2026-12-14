---
title: "Drill: drive one frame"
kind: forge
workspace: replay
env: node
summary: "Feed one command into the Blockfall engine. Keep the clock running between inputs and listen for the lock."
focus: ["src/drive.js"]
parts:
  - { title: "Read, advance, collect", file: src/drive.js, symbol: drive }
readonly: ["preview.js"]
preview: preview.js
needs: ["m39/l2-one-frame","m39/l1-start-the-tape","m01/l3-loop-and-gravity"]
---

Feed one command into the Blockfall engine. Keep the clock running between inputs and listen for the lock. Work in `src/drive.js`.

### 1. Read, advance, collect

`drive(world, key)` updates the supplied world in place. Use the functions already imported. The order is observable.

1. Return immediately if `finished(world)`. An ended run must stay still.
2. Call `applyKey(world, key)` if the key is not `null`. This helper uses the CPU movement buttons, including a slide to the floor with `S` and a hard drop with `X`.
3. In free play (`world.autoFall` is true), call `update(world.game, STEP)` even if there was no key. The engine measures milliseconds. `STEP` is 20.
4. Call `collect(world)` once in every mode. It completes entry and clear waits and counts each real landing. It leaves a copy of the last landing in `world.last`.

Turn-based CPU replays preserve hold and the seeded bag, with `autoFall` off. The practice board lets you think for as long as you like. A quiet puzzle frame costs time in a race but never moves the piece.

## Try it in play

Press **Wait 25** and check the row. The first piece falls once in free play. Switch to **Puzzle**, wait again, then press **Drop** to finish the two-row clear.

## Hints

### Gravity only responds to keys

A quiet frame skips `applyKey` alone. Do the clock check next, outside the input check.

### Off by one column at lock

The press must reach the current piece before the clock can lock it.

### The drop looks frozen

The engine may be in its clear or entry phase. The supplied `collect` closes those phases and drains the event list.
