---
title: "Drill: put pressure on a long chain"
kind: forge
workspace: studio
env: node
summary: "Compress an unbounded count into a safe visual range and animate it with a repeatable signal."
focus: ["src/energy.js"]
parts:
  - { title: "Scale the pressure", file: src/energy.js, symbol: pressure }
  - { title: "Pose the counter", file: src/energy.js, symbol: counter }
readonly: ["preview.js"]
preview: preview.js
needs: ["m18/l5-pressure"]
---

Open `src/energy.js`. The stage asks you for the pose of each counter on every frame. Both counters use the same function.

### 1. Scale the pressure

`pressure(count)` clamps a negative count to 0, then returns `n / (n + 8)`.

### 2. Pose the counter

`counter(count, time, still)` returns a new object. Use milliseconds for `time`.

| Field | Value |
| --- | --- |
| `power` | Your pressure |
| `scale` | `1 + .1 * power` |
| `dx` | `3 * power ** 2 * wave` pixels |
| `lean` | `.075 * power ** 2 * Math.sin(time / 73)` radians |

Use `.7 * Math.sin(time / 47) + .3 * Math.sin(time / 13)` for `wave`. With `still` true, return exactly zero for `dx` and `lean`. Keep the power and scale.

Compare the badge at **8** and **40**, then bring it down to **1**. Check that the digits stay inside the strip. A landing updates the counters through the rules you already have.

## Hints

### The meter breaks at a negative count

Clamp the count before using it in both parts of the fraction.

### How do I sample the wave?

Work out `power` and `wave` first. Neither needs to be stored between frames.

### Still mode shrinks the counter

Compute one movement factor, `still ? 0 : power ** 2`. Use it in both movement fields, leaving scale alone.
