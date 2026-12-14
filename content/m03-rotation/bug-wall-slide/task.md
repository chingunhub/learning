---
title: "No kick off the wall"
kind: bughunt
scene: m03/d7-kick-table
summary: "The square is one column outside the left wall. A one-cell nudge to the right should let it fit. The turn fails even though the grid is empty."
---

The square is one column outside the left wall. A one-cell nudge to the right should let it fit. The turn fails even though the grid is empty.

## Reproduce it

Open **Trace** and watch the two candidate positions for `findKick`. Offsets are written `[dRow, dCol]`. Say which coordinate should change before the loop tries `[0, 1]`.

## Prove the fix

The returned square should start at row 6, column 0. Its input should stay put. Invent a kick that only moves up and check that it changes just the row. Keep the rule that the first legal offset wins.

## Hints

### 1

Read the candidate just before collides sees it.

### 2

A row measures height. A column measures distance from the left edge. Compare each name with the field which receives it.

### 3

Check the order of the two variables where each offset is unpacked.
