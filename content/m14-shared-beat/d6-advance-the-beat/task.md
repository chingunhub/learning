---
title: "Drill: advance the world"
kind: forge
workspace: echo-vault
env: node
summary: "Sample signals, gather intents, and settle a whole turn before checking the exit."
focus: ["src/world.js"]
parts:
  - { title: "Place all the actors", file: src/world.js, symbol: makeWorld }
  - { title: "Resolve one beat", file: src/world.js, symbol: stepWorld }
readonly: ["preview.js"]
preview: preview.js
needs: ["m14/l6-advance-the-beat","m13/l3-push-a-crate","m14/l4-wire-the-plates","m14/l5-settle-the-pushes"]
---

Implement `makeWorld(room, echoes = 0)` and `stepWorld(room, world, commands)` in `src/world.js`. Import the three rules you have already built.

### 1. Place all the actors

A fresh world is `{ actors, crates, tick: 0, won: false }`. Start `echoes + 1` actors at spawn and copy the blueprint crates.

### 2. Resolve one beat

- Give every actor its command in array order. A missing command means wait (`'.'`). Compute open channels once on the input world.
- Resolve every actor's intent together. Set `tick` to the previous tick plus one. Set `won` when the live runner finishes on the exit.
- A terminal world remains terminal on every later input. Keep earlier worlds and the room intact.

In the preview, press **Reset beat**, then press Right twice. The first press powers the gate and the second moves the runner into it.

## Try it in play

Press Right once. Compare the saved door state with the next one. Switch to **Echo right** and press Right again. You can enter A on the very beat the echo releases it.

## Hints

### An echo has replaced the runner

With two echoes, the world starts with three actor entries and the last entry is the runner. Give the world its own crate array.

### The second player gets a different choice

Pass the same world and the same open-channel array to each call of `propose`.

### A crate moves twice on the same beat

Pass the full proposal list to `resolve`. Its two output arrays are the positions for the new world.

### The exit counts an echo as the player

Check the last resolved actor against `room.exit`. If the old world had already won, return before advancing its clock.
