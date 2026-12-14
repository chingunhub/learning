---
title: "Drill: let chat refill over time"
kind: forge
workspace: multiplayer
env: node
summary: "Give every profile a small message budget. See the difference between a lively exchange and continuous spam without running a timer for every player."
focus: ["src/bucket.js"]
readonly: ["preview.js","court.js","refill.js"]
preview: preview.js
needs: ["m36/l25-room-to-breathe"]
---

Implement `spend(bucket, now)`. It returns `{ bucket:{ at, credit }, wait }`. Use the supplied `price = 1500` and `capacity = 4 * price`. Don't change the incoming bucket.

1. Start a missing bucket at full capacity at `now`.
2. Choose `at` as the later of `now` and the previous timestamp. Add one credit per elapsed millisecond, capped at capacity.
3. If at least one price fits, subtract it and return a zero wait. Otherwise spend nothing and return the missing amount as `wait`.
4. Return the new timestamp and balance in either case. Repeated timestamps are legal.

The host calls your function once per accepted text candidate and stores the new bucket against the verified name. In Chat try to spend the whole burst.

## Hints

### The first post has no balance

`bucket ?? { at:now, credit:capacity }` gives you a starting point.

### Time runs backwards

Use a non-decreasing clock even if the incoming time is unexpectedly earlier. Clamp the balance before spending.

### A rejected message spends credits

`Math.max(0, price - available)` is the wait. A positive wait means the balance should be preserved.
