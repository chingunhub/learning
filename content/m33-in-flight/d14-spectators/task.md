---
title: "Drill: admit a spectator"
kind: forge
workspace: multiplayer
env: node
summary: "List the public games in progress. Give a third window a view of both wells without letting it touch the controls or join a private game."
focus: ["src/observe.js"]
parts:
  - { title: "List public rooms", file: src/observe.js, symbol: gallery, cue: "function list(" }
  - { title: "Join as a spectator", file: src/observe.js, symbol: gallery, cue: "function watch(" }
  - { title: "Find the watched room", file: src/observe.js, symbol: gallery, cue: "function find(" }
  - { title: "Handle the next action", file: src/observe.js, symbol: gallery, cue: "function handle(" }
readonly: ["preview.js","court.js","spectators.js"]
preview: preview.js
needs: ["m33/l14-spectators"]
---

Write `gallery(match)` around your director. It returns `{ handle, find, list }` and keeps a `watching` Map. Accept client IDs as the first argument to `find` and `handle`.

### 1. List public rooms

`list()` includes only live rooms with an empty code, in creation order. Each row is a fresh `{ number, names, rule }` with two display names and no socket IDs.

### 2. Join as a spectator

For `handle(id, { kind:'watch', number })`, reject a seated or waiting ID. Require an existing **public live** room of exactly that number. Return false on failure and leave any earlier view alone. On success map the watcher to the room and return true.

### 3. Find the watched room

`find(id)` returns only a **watched** room. Keep its result visible. Forget it if it has been removed from `match.rooms`.

### 4. Handle the next action

`leave` removes the watch link and forwards the command so ordinary players can also leave. Refuse every other command from an active watcher with false. Forward ordinary commands and their return values to `match.handle`.

Use **Spectator** on a live match. Open Network there and see which of the counters are still available.

## Hints

### A private game appears in the list

A room is public when its `code` is the empty string. Use the same filter in the list and the watch path.

### Waiting and watching at once

`[...match.rooms]` gives you an array. `match.waiting().some(p => p.id === id)` can rule out a seat that is still in line.

### The final board disappears too soon

Test `match.rooms.has(room)` rather than `room.phase` in find. A result that already has an audience can stay visible.
