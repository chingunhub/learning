---
title: "One slide too many"
kind: bughunt
scene: m05/d11-lock-delay
summary: "A player survives a landing with an extra sideways move after using the entire lock reset budget. It only happens once per piece."
---

A player survives a landing with an extra sideways move after using the entire lock reset budget. It only happens once per piece.

## Reproduce it

**Trace** starts a square just above the floor, with one reset left. It slides left, rests another 100 ms, then slides back. Watch the column, `lockTimer` and `lockResets` separately. The player is still allowed to move after the last reset.

## Prove the fix

The first slide should buy time. The second slide should change columns without buying any time. Check the very first slide as well as both sides of the limit.

## Hints

### 1

Separate permission to move from permission to restart a countdown.

### 2

The counter records how many resets were already used. Check the value immediately before the second slide.

### 3

When the used count equals MAX_LOCK_RESETS, the budget is empty.
