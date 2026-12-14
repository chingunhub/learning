---
title: "The borrowed future"
kind: bughunt
scene: m40/d4-second-take
summary: "You take control one frame before a drop. On the new strip that piece has already landed."
---

You take control one frame before a drop. On the new strip that piece has already landed.

## Reproduce it

In **Stack study**, jump to the first gold mark and step back once. Remember the piece and its landing guide. Choose **Take over**, move left once and stop. Scrub back to the cut and compare it with **Original**.

## Prove the fix

The same command should survive a cut exactly on it and vanish a frame earlier. Try cutting before the first command, too. In every case the source tape should stay playable.

## Hints

### 1

Find the last frame that both runs are allowed to share.

### 2

Compare the frame count of the branch with the number you pass to branch.

### 3

Frame n already includes its input. Counting an extra frame borrows a move from the future.
