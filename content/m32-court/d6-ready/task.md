---
title: "Drill: lock the rules when both are ready"
kind: forge
workspace: multiplayer
env: node
summary: "Build a two-seat lobby with a host, rules and ready flags. Start exactly once after both players agree to the same rules."
focus: ["src/lobby.js"]
parts:
  - { title: "Seat two players", file: src/lobby.js, symbol: table }
  - { title: "Change the rule", file: src/lobby.js, symbol: configure }
  - { title: "Signal the start", file: src/lobby.js, symbol: ready }
readonly: ["preview.js","court.js"]
preview: preview.js
needs: ["m32/l6-ready"]
---

Write the state transitions in `src/lobby.js`. The earlier arrival is always seat 0, the host. The server supplies a round number.

### 1. Seat two players

`table(pair, number)` returns `{ number, players, rule:'Duel', phase:'lobby' }`. Give each player a **new** record with just `{ id, name, ready:false }`.

### 2. Change the rule

`configure(room, id, rule)` updates the room in place. Allow a change only in the lobby, only for the host and only for a different valid preset. Accept `Duel`, `Zone` and `Crossfire`. Reset both ready flags on a real change. Return true only if you changed the rule.

### 3. Signal the start

`ready(room, id, value)` updates the caller's flag in place only in the lobby. Require a seated ID and a real boolean. When both are ready, change phase to `'live'` and return true. Return false in every other case, including another ready packet after the start.

The preview lets you leave the experiment and pair again if you want to try a second order of events.

## Hints

### A lobby edit changes the original players

Map the pair to new objects. Copy only the two fields the lobby needs.

### A rejected change resets readiness

In `configure` reject wrong phase, role, preset or unchanged value before touching any flags.

### The match starts twice

Set the caller's flag to exactly `value`. Once `every` player is ready, write the new phase before returning true.
