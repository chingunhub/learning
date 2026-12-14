---
title: "Drill: run the live game in Node"
kind: forge
workspace: multiplayer
env: node
summary: "Put the queue, lobby and simulation in one server. Play a real duel and verify that a key can move only its owner's piece."
focus: ["src/director.js"]
parts:
  - { title: "Manage rooms", file: src/director.js, symbol: director, cue: "function handle(" }
  - { title: "Route live input", file: src/director.js, symbol: director, cue: "Route live input" }
  - { title: "Run the clock", file: src/director.js, symbol: director, cue: "function clock(" }
readonly: ["preview.js","court.js","venue.js","netScreen.js","live.js","live.css"]
preview: preview.js
needs: ["m33/l10-duel"]
---

Compose your earlier modules in `director(seed, events)`. The starter already owns a waiting line, room Set and `find(id)`. Clients are identified by the first argument of `handle`. Use your earlier functions for the game rules.

### 1. Manage rooms

- `leave` withdraws the ID from the line and removes its room, if any, for both players.
- `join` is for a player without a room. Pass `{id, name, code}` and `events.compatible` to `enter`. Save the returned line. Give each new pair a `table` with a unique number starting at 1. Attach the room's `code`, add it to `rooms` and call `events.pair?.(room)`.
- For a seated player, `rule` calls `configure` and `ready` calls `ready` with `command.value`. Only the start signal creates `room.world` with `round(room, seed + room.number)`. Give it `room.boxes` with an `inbox(room.number)` per seat. Then call `events.start?.(room)`.

### 2. Route live input

For a live room return the result of `accept` on the sender's own mailbox for an input. All other unhandled messages do nothing.

### 3. Run the clock

Call `advance` once per live room per update. Do three things on each tick.

1. Build an array of keys with `supply` for the two matching seats. Return it from the read callback.
2. In the done callback, `confirm` both mailboxes, then call `events.tick?.(room, tick, keys, hits)` with the same keys.
3. After advance, an outcome changes the room phase to `'result'`. Call `events.finish?.(room)` once.

Use `events` only for the supplied callbacks. Keep the Node timer and sockets in the provided `venue.js`. Run a duel in Play and watch a late key pass from Sent through Received to Applied.

## Hints

### A playing client queues again

Each message needs one call to `find(id)`. Queue logic is for people without a room. Seat input is for people already playing.

### Who owns the incoming move?

Use `room.players.findIndex(p => p.id === id)`, even if the message tries to supply a seat number. The two inboxes should never be the same object.

### Two rooms share the same commands

Declare `let keys` inside the room loop, before calling advance. Assign it in read and use it again inside done. Only live rooms spend time, so a finished room never calls finish again.
