---
title: "Drill: issue a one-use ticket"
kind: forge
workspace: multiplayer
env: node
summary: "Practise dropping a connection in the lobby. Keep the seat for eight seconds and let only the window holding its latest ticket reclaim it."
focus: ["src/ticket.js"]
parts:
  - { title: "Issue a ticket", file: src/ticket.js, symbol: passes, cue: "function issue(" }
  - { title: "Reserve the seat", file: src/ticket.js, symbol: passes, cue: "function hold(" }
  - { title: "Reclaim the seat", file: src/ticket.js, symbol: passes, cue: "function claim(" }
  - { title: "Expire old tickets", file: src/ticket.js, symbol: passes, cue: "function expire(" }
readonly: ["preview.js","court.js","leases.js","returnTrip.js","return.css"]
preview: preview.js
needs: ["m34/l15-a-seat-ticket"]
---

Implement `passes(make)`. The provided Map stores a single row per game ID. `make()` returns a fresh unique ticket. Use the times supplied as arguments. All times in this exercise are finite milliseconds.

### 1. Issue a ticket

`issue(id)` creates a new ticket, stores `{ ticket, until:null }` under the ID and returns the ticket. This replaces any previous ticket.

### 2. Reserve the seat

`hold(id, until)` changes only a connected record. Remember the deadline and return true. Return false for unknown IDs and repeated holds.

### 3. Reclaim the seat

`claim(ticket, now)` finds a matching **disconnected** row whose deadline is still in the future. Remove it immediately and return its ID. Otherwise return `null` without changing anything.

### 4. Expire old tickets

`expire(now)` removes all disconnected rows due at or before now and returns their IDs in Map order. Connected rows never expire.

The starter supplies `drop(id)` for a deliberate departure.

Try disconnecting in the Ready lobby and choose **Reclaim seat**. A pending vote should have been withdrawn. In this drill, losing a connection during a live game still ends the room.

## Hints

### A second disconnect extends the deadline

`active.get(id)` may be missing. Check for the row and a strict `null` deadline before setting it. A second disconnect must leave an earlier deadline alone.

### Finding a seat by its ticket

`for (const [id, row] of active)` visits each pair. The league is small enough to search directly for a ticket.

### Expired seats never get reported

A claim consumes only a valid ticket. Leave expired tickets for the sweep so it can return each lost ID once.
