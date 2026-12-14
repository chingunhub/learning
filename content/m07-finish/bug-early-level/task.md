---
title: "Halfway to a new level"
kind: bughunt
scene: m07/d15-level-up
summary: "The game speeds up at five lines. At ten lines the level display looks right again. A tester who only checked multiples of ten missed it."
---

The game speeds up at five lines. At ten lines the level display looks right again. A tester who only checked multiples of ten missed it.

## Reproduce it

Run **Trace** on either side of 5 and 10. Try dividing each input by the lines per level on paper. Which part of that result describes a completed group of rows?

## Prove the fix

Level 1 lasts through the first nine lines. Level 2 starts at ten. Add 19 and 20 to your example. Keep the speed limit and the timing calculation intact.

## Hints

### 1

A level counts completed groups.

### 2

Look at 0.49, 0.5 and 0.99. Which rounding rule treats them the same way?

### 3

Keep only the whole groups with Math.floor and count from level 1.
