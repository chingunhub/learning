---
title: "Master can’t see the roof"
kind: bughunt
scene: m30/d24-pocket
summary: "A finished triple setup looks like an incomplete one to Master. The slot has all the right empty cells. Adding the block above the shaft makes no difference to the readiness flag."
---

A finished triple setup looks like an incomplete one to Master. The slot has all the right empty cells. Adding the block above the shaft makes no difference to the readiness flag.

## Reproduce it

Run **Trace** on the two packed boards. The only difference is a bit in the fifth row. Draw the centre of the T and the direction of its wing. Which space must stay empty for the turn to enter?

## Prove the fix

A roof over column 4 should make this position ready. Removing the roof should lower its rating. Mirror the rows and check that the opening is recognised on the opposite side. Leave final reachability to the route search.

## Hints

### 1

Find the candidate with its base at 0 and its centre at 4.

### 2

The wing needs an opening. The block you are looking for sits over the shaft.

### 3

For a triple, test the intersection of the roof row and the shaft mask when setting ready.
