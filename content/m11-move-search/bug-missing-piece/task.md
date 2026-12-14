---
title: "An O vanishes from the forecast"
kind: bughunt
scene: m11/d5-use-the-pocket
summary: "The CPU swaps its L for the T in hold. It expects an S next, even though O is still at the front of the queue. Its second move falls apart."
---

The CPU swaps its L for the T in hold. It expects an S next, even though O is still at the front of the queue. Its second move falls apart.

## Reproduce it

In **Trace**, compare the keep and swap branches of this one decision. Write the active piece, pocket and next two letters on separate lines. How many letters should you still have?

## Prove the fix

After the swap the active piece is T, the pocket contains L, and both branches can still see O then S. Try setting `hold` to `null`. Explain why that case really does spend the O. Neither branch should mutate the other.

## Hints

### 1

Follow the lifetime of the O. Has any move actually played it?

### 2

The incoming piece has two possible sources. The queue should shrink in exactly one of those cases.

### 3

Use a slice starting at 1 only when you take a piece from the queue. Otherwise preserve every letter in a new array.
