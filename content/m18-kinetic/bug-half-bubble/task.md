---
title: "A bubble has a flat side"
kind: bughunt
scene: m18/d8-film
summary: "A single bubble at the top left of a patch looks round. Move it to the bottom right and part of the skin seems to stay behind."
---

A single bubble at the top left of a patch looks round. Move it to the bottom right and part of the skin seems to stay behind.

## Reproduce it

Open **Trace**. Two patches are mirror images across both axes. Sample a point very close to each occupied corner, then sample the empty opposite corners. The sign should tell you whether you are inside the film.

## Prove the fix

Both occupied corners must read as inside and both empty corners as outside. Try an uneven pair of coordinates, such as 0.08 and 0.33. Keep the shape of the joins when you add a neighbouring cell.

## Hints

### 1

Use a patch with exactly one filled corner.

### 2

In the four-bit mask, 1 and 8 are opposite corners. Which two axes move when you turn a square halfway around?

### 3

For corner 8, measure both distances from the far edges.
