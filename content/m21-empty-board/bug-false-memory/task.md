---
title: "Perfect remembers the wrong future"
kind: bughunt
scene: m21/d8-memory
summary: "The solver sees a position twice. It has an I in hold both times. On the second visit it can finally use that I, but it reuses a failure from the first visit."
---

The solver sees a position twice. It has an I in hold both times. On the second visit it can finally use that I, but it reuses a failure from the first visit.

## Reproduce it

Run **Trace** and inspect the two keys as strings. The board, bag, pocket and remaining turns agree. Can you name a legal first move in one position that is impossible in the other?

## Prove the fix

The two keys must differ. Two genuinely equivalent copies of the second position must produce identical keys. Keep the compact occupancy masks and the search limit in the key.

## Hints

### 1

A good key describes future choices. A screenshot misses some of those choices.

### 2

Look for which property changes between calls. Does the key carry that information?

### 3

Include the permission to hold as well as the type stored in hold. A single 0 or 1 is enough.
