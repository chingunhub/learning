---
title: "Same landing, same reward?"
kind: bughunt
scene: m20/d1-method-of-arrival
summary: "A bot rotates an S high above a slot. A second route kicks it into the very same cells at the last moment. Both get an ordinary landing, even though the second route earned a mini."
---

A bot rotates an S high above a slot. A second route kicks it into the very same cells at the last moment. Both get an ordinary landing, even though the second route earned a mini.

## Reproduce it

Open **Trace**. Step through the first route. The second one begins just above the slot to save you seventeen down inputs. Compare the occupied cells and the distance travelled during each final drop.

## Prove the fix

The first answer should be `none` and the second `mini`. Preserve the difference between a zero-distance lock and a move that actually translated the piece. A failed input should still reject the route.

## Hints

### 1

A successful turn leaves evidence. Under which conditions does that evidence reach the scorer?

### 2

Distinguish pressing drop from moving down. They do not always occur together.

### 3

Keep the previous turn and kick flags on a zero-distance drop. Clear both flags on a falling one.
