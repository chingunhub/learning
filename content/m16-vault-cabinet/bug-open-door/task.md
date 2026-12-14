---
title: "The winning tape won’t load"
kind: bughunt
scene: m16/d10-bottle-a-run
summary: "A valid replay disappears when its last move reaches the exit exactly at the room’s beat limit. Shorter recordings import just fine."
---

A valid replay disappears when its last move reaches the exit exactly at the room’s beat limit. Shorter recordings import just fine.

## Reproduce it

Open **Trace**. The exit is two cells from the player. There are exactly two beats. Compare `R` and `RR`. Does the second replay make it as far as creating a world?

## Prove the fix

A recording exactly at the limit must load. A longer one must still be rejected. Compare a recorded tape with a live track at the same boundary. Keep the version and room checks intact.

## Hints

### 1

Find the first return that stops playback.

### 2

The limit is a legal final beat. A move after the limit is different.

### 3

Allow a command string whose length equals the limit as well as shorter strings.
