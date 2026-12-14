---
title: "Drill: light the film"
kind: forge
workspace: studio
env: node
summary: "Use the surface direction, a narrow band and phase-shifted RGB channels for reflections that follow the rim."
focus: ["src/light.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m18/l9-iridescence"]
---

In `src/light.js`, `shade(d, nx, ny)` returns three **extra light** values in red, green, blue order. The brush adds them to the original pigment. A supplied `bell` gives the smooth hill from the lesson.

## Your task

1. Use `Math.max(0, -.6 * nx - .8 * ny)` for `facing`.
2. The white reflection is `1.35 * facing ** 8 * bell((d - .10) * 31)`. Add a fine white edge of `.42 * bell((d - .012) * 95)`.
3. The coloured rim has strength `.62 * bell((d - .045) * 21)`. Let `phase = d * 44 + nx * 4 - ny * 3`.
4. For channel `i` from 0 to 2, add both white terms to the rim strength times `.5 + .5 * Math.sin(phase + i * 2 * Math.PI / 3)`.

Return the three numbers **without rounding or clamping**. The image buffer handles saturation after mixing the pigment. The input samples include the tiny band just outside the rim used to soften the silhouette.

## Hints

### Where does the glint come from?

Make a local name for each of the three amounts of light. Only the reflection depends on the eighth power.

### The whites look tinted

The two white terms are the same for all three channels. Compute them once.

### All three channels look alike

A loop with three pushes or `[0, 1, 2].map(...)` will give the brush the array it needs. Multiply the whole shifted wave by the rim strength.
