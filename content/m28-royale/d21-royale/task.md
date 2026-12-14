---
title: "Drill: turn a duel into battle royale"
kind: forge
workspace: modes
env: node
summary: "Run seven independent opponents together, join as an eighth player and award shared places without giving an advantage to the first seat."
focus: ["src/royale.js"]
parts:
  - { title: "Build the roster", file: src/royale.js, symbol: arena }
  - { title: "Transfer control", file: src/royale.js, symbol: steer }
  - { title: "Run one tick", file: src/royale.js, symbol: tick }
readonly: ["preview.js","crowd.js","src/stands.js","src/stands.css"]
preview: preview.js
needs: ["m28/l21-royale"]
---

Finish the adapter in `src/royale.js`. The viewer starts the worker pool and passes its `ask` method to `tick`. Your code decides who owns the keys, who is still playing and who earned which place.

### 1. Build the roster

`arena(teams, seed, zone = true)` builds a `roster`. Set `match.driver` to the index of the first human team, or -1. Only that seat stays human. Set each seat's `mode` from its team or `'cycle'` by default. Start `pin`, `rank` and `ended` at null. Return the match.

### 2. Transfer control

`steer(match, index)` changes local control. Reject a finished match, a duplicate index, or a missing or eliminated destination. Accept -1 for watching. Use `control` to hand the old seat back and take the new one. Return whether anything changed.

### 3. Run one tick

`tick(match, dt, key, ask)` returns `[]` while paused or finished. Otherwise put the key only at the driver's index in an array. Run `step(match, dt, keys, ask, aim)` once.

Count survivors. For any seat with `ended === null`, stamp a loss with `rank = survivors + 1` and `ended = match.ms`. On a final verdict stamp the surviving winner first too. Leave prior places alone. If the driver is out, release their controls and set `match.driver = -1`, even on the last frame.

Return the receipts. Use Play to watch a whole arena or join as an eighth player.

## Hints

### Which seat belongs to a spectator?

`teams.findIndex(team => team.human)` gives the spectator sentinel automatically.

### Taking over from the stands

A spectator has no seat to pass to `control`. Check for -1 on each side of a transfer.

### Eliminations give inconsistent places

Separate the call to `step` from the loop that stamps rankings. No splicing, sorting or per-player ticks.
