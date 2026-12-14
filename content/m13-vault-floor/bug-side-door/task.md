---
title: "A shortcut through the right edge"
kind: bughunt
scene: m13/d2-take-a-step
summary: "Step right from the last column and the explorer appears at the far left of the next row. The same move works normally in a corridor with walls."
---

Step right from the last column and the explorer appears at the far left of the next row. The same move works normally in a corridor with walls.

## Reproduce it

In **Trace**, turn the room into a drawing three cells across. Mark cell 2. Where does index 3 live? Decide whether each of the three commands should succeed.

## Prove the fix

From cell 2, moving right must leave you there. Down reaches 5. From 3 you cannot walk left into 2 either. Changing the width must preserve both edges.

## Hints

### 1

A valid array index can still point to the wrong row.

### 2

Check the coordinates after adding the direction, before converting them back to an index.

### 3

The first column is zero. A column equal to the width is already out of bounds.
