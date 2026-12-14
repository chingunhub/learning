---
title: "Drill: release the controls and settle a timeout"
kind: forge
workspace: multiplayer
env: node
summary: "Clear held directions and pending keys on the server. Let gravity continue while someone reconnects, then declare a forfeit exactly once if their time runs out."
focus: ["src/grace.js"]
parts:
  - { title: "Release all inputs", file: src/grace.js, symbol: silence }
  - { title: "Resolve timeouts", file: src/grace.js, symbol: forfeit }
readonly: ["preview.js","court.js","deadlines.js"]
preview: preview.js
needs: ["m34/l16-hold-the-seat"]
---

Complete two functions in `src/grace.js`. Return a boolean so the server can tell whether to notify observers.

### 1. Release all inputs · `silence(room, id)`

Return false for a room outside `'live'` or an unknown seat. Otherwise call `letGo` for that seat's game, empty its `commandQueue` and the matching inbox's `queued` array. Rewind that `box.last` to `box.ack`. Leave the rest of the game and the other mailbox alone. Return true.

### 2. Resolve timeouts · `forfeit(room, ids)`

The array contains every expiring ID in this sweep, or the ID of a player who conceded. Ignore IDs from other rooms. Return false if this is not a live room, a result already exists, or nobody here is leaving.

On success write `room.world.match.outcome = { winner }` with the surviving ID or `null` for a draw. Change `room.phase` to `'result'` and return true. The venue then calls its finish hook. Don't add a second timer or fake a piece collision.

Try the live **Cut link** experiment. Restore and move as soon as you get back. The old keys should stay gone.

## Hints

### A stranger clears a real mailbox

One index from `room.players.findIndex` works for both the match seats and the mailboxes. Reject −1 before touching either.

### Old inputs fire after reconnecting

An automatic lock might have moved the first request inside the engine. Clear both arrays. Only the played prefix counts across a restart.

### Both players miss the deadline

Filter the two room players by absence from `ids`. If both remain there is nothing to do. If neither remains use a null winner.
