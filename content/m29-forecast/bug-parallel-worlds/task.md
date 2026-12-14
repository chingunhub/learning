---
title: "One imaginary drop affects the next"
kind: bughunt
scene: m29/d20-footprints
summary: "Two possible O placements fit an empty board. Try each one on its own and it works. Compare them side by side and the second future seems to contain two pieces."
---

Two possible O placements fit an empty board. Try each one on its own and it works. Compare them side by side and the second future seems to contain two pieces.

## Reproduce it

**Trace** tries the left edge, then the right edge. The bit patterns are stored bottom first. Watch the identity tag on the original `rows` array. When should it acquire its first element?

## Prove the fix

After both alternatives the parent must still be empty. The left future has rows 3 and 3. The right future has rows 768 and 768. Reverse the order and verify that both outcomes are unchanged.

## Hints

### 1

Compare the parent after only the first call.

### 2

A new name can still point to the same row list. The bit masks themselves are just numbers.

### 3

Make an independent array before combining the pose with the existing rows. A shallow copy is enough for numbers.
