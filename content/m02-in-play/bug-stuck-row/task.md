---
title: "One full row survives"
kind: bughunt
scene: m02/d5-lock-and-clear
summary: "A single line disappears correctly. Fill the bottom two rows together and the score sometimes says one. The other full row is still sitting in the well."
---

A single line disappears correctly. Fill the bottom two rows together and the score sometimes says one. The other full row is still sitting in the well.

## Reproduce it

In **Trace**, make a tiny drawing of the bottom three rows. The blue mark is directly above the two full rows. Stop after the first deletion and label the rows again. Which row does the loop visit next?

## Prove the fix

Make the example print `[2, "blue"]`. Try a gap between the full rows as well. Clearing must leave the original grid 20 rows high, with independent empty rows at the top.

## Hints

### 1

Track a row by its cells as well as its current index.

### 2

The deletion shrinks the grid. A new row immediately joins at the other end. Which direction did the unchecked rows shift?

### 3

Try visiting the top first. When a row comes out and a blank joins at the top, every row below the one you just processed keeps its number.
