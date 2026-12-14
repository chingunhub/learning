---
title: "Drill: finish the multiplayer clubhouse"
kind: forge
workspace: multiplayer
env: node
summary: "Send an invitation, play a ranked or private duel, edit a replay and congratulate your opponent. Finish the room by making a retry leave just one message."
focus: ["src/club.js"]
parts:
  - { title: "Look for a receipt", file: src/club.js, symbol: deliveries, cue: "function submit(" }
  - { title: "Process a new post", file: src/club.js, symbol: deliveries, cue: "Only a new, valid" }
readonly: ["preview.js","court.js","reliable.js","delivery.js"]
preview: preview.js
needs: ["m36/l28-the-clubhouse"]
---

Finish `deliveries(limit = 24)` in `src/club.js`. Return `submit(packet, seat)`. The trusted venue supplies a seat only when the signed-in profile can access the conversation. Use a Map of successful post IDs.

### 1. Look for a receipt

1. Require a seat with `name` and `scope` and a matching `packet.scope`. Otherwise return `{ status:'closed' }`.
2. Require a string `packet.key` of 1–48 ASCII letters, digits, underscores or hyphens. Otherwise return `{ status:'invalid' }`.
3. Look up the combination **scope, name, key**. For a saved result return `{ status:'saved', id }` with the original ID. No new charge or append.

### 2. Process a new post

1. For a new request, `seat.muted` returns `{ status:'muted' }`. An invalid `body(packet.body)` returns `{ status:'invalid' }`.
2. Call `seat.cost()` once. If it gives a positive number return `{ status:'wait', wait }`. Store none of these refusals.
3. Append the clean body via `seat.append(seat.name, data)`. Remember the returned ID, evict the oldest success if above the positive limit and return `{ status:'saved', id }`.

In Chat, check **Miss a receipt**, send one of the seven stickers and choose **Retry same post**. Check both windows still have a single copy. Play a round and revisit your earlier tools from the result screen.

## Hints

### Two players chose the same post ID

The trusted seat supplies the name and scope. Verify the requested scope before looking at your Map. A JSON array makes a stable unambiguous key.

### A retry spends more credit

Use `seen.has(slot)` for a remembered success. That ID can even be zero in a test. Leave the body and budget alone on this path.

### How long do receipts stay in memory?

In a Map the earliest inserted key is `seen.keys().next().value`. Delete it after saving the new receipt if necessary. A retry never needs to reorder the Map.
