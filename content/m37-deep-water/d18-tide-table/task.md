---
title: "Drill: pack a current for the tentacles"
kind: forge
workspace: studio
env: node
summary: "Reuse the wave from the sky lesson. Take evenly spaced samples and pack all three layers into a typed array."
focus: ["src/current.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m37/l18-tide-table"]
---

In `src/current.js`, write `pack(bytes, seconds, heat, wave)`. `wave` defaults to the `ribbon` you built in `src/sky.js`. The caller supplies a `Uint8Array` whose length is a multiple of four, possibly zero.

## Your task

For each sample `i` from left to right, find its centre as a fraction of the strip. Ask `wave(x, seconds, heat, layer)` once for each layer 0, 1 and 2, in that order.

Clamp each answer into 0 through 1. Multiply by 255 and round to the nearest integer with `Math.round`. Write the three results to **red, green and blue**. Set alpha to 255.

Overwrite the caller's array and return that same object. A zero-length strip makes no calls.

## A small check

If the wave returns `0.5`, `-0.1` and `1.2` at the first sample, its four bytes should read `128, 0, 255, 255`.

Move **Time** until the blue curve is near its highest point. Does the first sample agree with the end on the left? This drill changes the chart. The swimmer will use the chart in the next drill.

## Hints

### How many samples fit?

The number of samples is the length in bytes divided by four. At sample `i` the position is `(i + .5) / count`.

### Which byte belongs to this layer?

Inside a loop over samples, use a second loop for layers. The starting address of each sample is `i * 4`.

### A bright crest turns dark

If a crest becomes a trough, check the order. You have to clamp the number before assigning it to a byte.
