---
title: "Drill: join the bubbles"
kind: forge
workspace: studio
env: node
summary: "Turn sixteen corner patterns into a continuous surface using signed distances, reflection and one rule for each kind of join."
focus: ["src/bubble.js"]
readonly: ["preview.js","film.js"]
preview: preview.js
needs: ["m18/l8-film"]
---

Open `src/bubble.js`. Write `distance(mask, x, y)`. A positive result means a point inside the film. Our `neck` and `notch` profiles are supplied so you can focus on the cases. Coordinates run from 0 to 1 and may stray a tiny amount outside that interval when we sample light.

## Your task

- 0 → `-1`. 15 → `.5`.
- 1, 2, 4, 8 → radius `.495` minus the distance to that corner.
- 6 and 9 → the **larger** depth of the two occupied corners.
- 3 → `neck(x) - y`. Reflect for 12. For 5 use `neck(y) - x` and reflect for 10.
- 7 → `notch(x, y)`. For 11, 13 and 14 reflect coordinates so the missing corner takes the place of the bottom right.

Use the mask table from [the last lesson](/learn/m18/l7-corners). Flip **Bubbles** off and on to check which cells are occupied. Focus on the sky showing through a diagonal pair. In the next drill you'll give this flat material a wet rim.

## Hints

### Mirroring a single corner

Start with `return .495 - Math.hypot(x, y)` for case 1. Use `1 - x` across the right edge and `1 - y` across the bottom.

### Diagonal cells have joined up

Mask 6 is 2 and 4. Mask 9 is 1 and 8. A helper for the circle depth makes these unions short.

### I have three neighbours

11 is missing the lower left, so flip x. 13 is missing the upper right, so flip y. 14 is missing the upper left, so flip both.
