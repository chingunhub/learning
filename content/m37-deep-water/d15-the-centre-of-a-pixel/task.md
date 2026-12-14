---
title: "Drill: sample the light at one pixel"
kind: forge
workspace: studio
env: node
summary: "Map a pixel centre to a shared coordinate system. Shade the soft edge of a glowing bell."
focus: ["src/pixels.js"]
parts:
  - { title: "Locate the pixel", file: src/pixels.js, symbol: point }
  - { title: "Soften the rim", file: src/pixels.js, symbol: ink }
readonly: ["preview.js","tank.js","tank.css"]
preview: preview.js
needs: ["m37/l15-the-centre-of-a-pixel"]
---

Open `src/pixels.js`. The preview draws one soft bell with your functions. The two sliders change the radius and the width of its rim. A second view shows the ink before the painter adds colour.

### 1. Locate the pixel

Write `point(col, row, width, height)`. Return a new array `[x, y]` for this pixel's **centre**, relative to the picture's middle. Right and up are positive. Both axes use the height of the picture as one unit. Row 0 is at the top.

### 2. Soften the rim

Write `ink(distance, feather)` for a signed distance to the rim. The feather width is positive. Map the interval from `-feather` to `feather` linearly from 1 down to 0. Clamp that result `t` to 0 through 1.

Return `t * t * (3 - 2 * t)`. This smooth curve starts and finishes with a flat tangent.

Try `point(0, 0, 8, 4)`. The result should be `[-.875, .375]`. At half a feather width **outside** the rim, the fraction is .25 and the ink is .15625.

## In the preview

Choose **Pixels**. Tap a cell just inside the rim and then one outside. Turn on **Smooth** to see what more samples buy you. The size of the bell should stay the same.

## Hints

### My picture is half a pixel off

Work in pixel units first. The centre of the first sample is (.5, .5). The picture's centre is halfway across and halfway down.

### The water is upside down

Subtract in the opposite order for y. If the first row is below zero, ask which number you put first.

### Feathered edges have a dark line

Try `.5 - distance / (2 * feather)` before clamping. If you feed a value above one into the easing curve, it can come back down again.
