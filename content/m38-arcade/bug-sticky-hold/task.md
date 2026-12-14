---
title: "The hold key vanished"
kind: bughunt
scene: m38/d26-your-keys
summary: "A player moved Hard drop onto C. The controls panel now shows C twice, Space does nothing and the player's favourite move is gone."
---

Moving Hold to an unused letter works fine. Swap Hold with Hard drop and the old key stops doing anything.

## Reproduce it

Use **Options → Controls**. Assign C to Hard drop and look at Hold. In **Trace**, compare the original object, the copy after one assignment and the copy returned by the function. Which binding was still available one line earlier?

## Prove the fix

Swap twice to recover the original layout. Then assign Zone to an unused letter. Make sure that moving one action leaves every other action reachable.

## Hints

### 1

A key can have an owner in the old layout even if it looks busy in the new one too.

### 2

Write the pair of original signals next to the pair of final signals. Where did the space character go?

### 3

Use the old layout to retrieve a key after the copy has changed.
