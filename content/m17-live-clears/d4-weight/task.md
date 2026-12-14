---
title: "Drill: give the well a soft landing"
kind: forge
workspace: studio
env: node
summary: "Turn drop distance and elapsed time into a bounded displacement. Respect reduced motion and prove the result is frame-rate independent."
focus: ["src/impact.js"]
parts:
  - { title: "Size the impact", file: src/impact.js, symbol: strength }
  - { title: "Bounce and settle", file: src/impact.js, symbol: offset }
readonly: ["preview.js"]
preview: preview.js
needs: ["m17/l4-weight"]
---

Open `src/impact.js`. Both functions return plain numbers. Draw nothing and leave the grid alone.

### 1. Size the impact

`strength(distance)` returns **2 pixels** at zero rows, **8 pixels** at sixteen rows, and a straight line in between. Clamp both ends.

### 2. Bounce and settle

`offset(distance, age, still)` returns the well's vertical displacement in pixels. Age is in milliseconds. Return exactly 0 before age 0, at or after 400 ms, or if `still` is true.

Inside the interval, multiply your strength by `Math.sin(age * Math.PI / 100)` and by `Math.exp(-age / 95)`. Leave the fraction intact.

The preview draws its small graph by asking your function about the same drop at different ages. Scrub to 50 ms, then to 150 ms. Check the sign in the readout. **Still** should flatten the graph without changing any score or position in the game.

## Hints

### Short drops bounce too far

Start from `distance / 16`. Clamp to the range 0 through 1, scale by 6 and add 2.

### Scrubbing changes the bounce

The clock is already an age. Don’t add it to another number between calls. Each sample is independent.

### Movement continues after the landing

Use an early return for still, negative ages and ages of 400 or more. The order of the factors in the product doesn’t matter.
