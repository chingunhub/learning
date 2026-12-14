---
title: "A bot that hates the left wall"
kind: bughunt
scene: m10/d1-read-the-stack
summary: "Mirror a staircase and the bot reports a completely different bumpiness. One score is even negative."
---

Mirror a staircase and the bot reports a completely different bumpiness. One score is even negative.

## Reproduce it

Run **Trace**. Read the first skyline from left to right, then read the mirror. Compute each step by hand. Which step subtracts from the total instead of adding to it?

## Prove the fix

The two staircases should both cost 2. Try a valley too. Going down two units and climbing back up two units should cost 4. Keep height and holes unchanged.

## Hints

### 1

Look at the first pair of neighbouring columns.

### 2

A step of height 2 has the same cost whichever end is higher.

### 3

Take the absolute value of each adjacent difference before adding it to the total.
