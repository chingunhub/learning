---
title: "Drill: scrub a real recording"
kind: forge
workspace: replay
env: node
summary: "Build a player that can go to any frame, backward or forward, without changing its recording."
focus: ["src/player.js"]
parts:
  - { title: "Return a moving playhead", file: src/player.js, symbol: player }
readonly: ["preview.js"]
preview: preview.js
needs: ["m39/l3-playhead","m39/l1-start-the-tape","m39/l2-one-frame"]
---

Build a player that can go to any frame, backward or forward, without changing its recording. Work in `src/player.js`.

### 1. Return a moving playhead

`player(tape)` returns a function `seek(request)`. The starter keeps the current `world`, a `frame` counter and an event `index` in the closure. Two calls to `player` must have independent clocks.

- Round a finite request down, then clamp it to `0..tape.frames`.
- When you seek behind the current frame, reset **all three** pieces of state. Construct the world with `makeWorld(tape.start)`.
- Visit the intervening frames in order. For each new frame, call `drive(world, key)` once. Use `null` if the next event belongs to a later frame or there are no events left. Advance `index` only when you use an event.
- Return the working world. A second seek to the same frame does nothing. Continuing forward should reuse that world.

The returned game will keep moving when you seek again. Read a number or make a drawing before the next call. A seeded random function lives inside it, so cloning the game is a poor rewind strategy.

## Try it in play

Play **Stack study** at quarter speed. Step across a drop, go back one frame and advance again. Check the held piece, queue and points as well as the well. Then record a few of your own moves.

## Hints

### The queue changes on rewind

Every new world must start the same random stream. Reset the event index and frame too.

### The last input vanished

An event at the target frame belongs in the output. Increment the frame and then compare with the next event.

### A quiet ending hangs

The loop should count frames. Events are an optional extra inside that loop.
