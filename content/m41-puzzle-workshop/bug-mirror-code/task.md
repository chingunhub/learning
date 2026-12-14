---
title: "Through the looking glass"
kind: bughunt
scene: m41/d8-share-a-board
summary: "Your friend loads the same challenge. The queue and goal survive, but the overhang appears on the other wall."
---

Your friend loads the same challenge. The queue and goal survive, but the overhang appears on the other wall.

## Reproduce it

In **Workshop**, pick **T pocket**. Copy its board code and choose **Load board** with that same text. Check the overhang. Now try the symmetric **Square** puzzle. Why does that one hide the defect?

## Prove the fix

Export one occupied cell against the left wall. It must end in `e8` and come back against the left wall. Check the other edge, a blank row and a real overhang, too.

## Hints

### 1

Use a single block instead of a complete puzzle. Which position has weight one?

### 2

A known good reader places a value of 512 at the left. Check the order of the encoder loop.

### 3

Each multiply by two shifts old bits left. Feed in the leftmost cell first.
