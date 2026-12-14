---
title: "Drill: drive the aurora"
kind: forge
workspace: studio
env: node
summary: "Drive a moving sky from two game signals and smooth the result consistently across different frame rates."
focus: ["src/sky.js"]
parts:
  - { title: "Pick the signal", file: src/sky.js, symbol: target }
  - { title: "Ease the transition", file: src/sky.js, symbol: follow }
  - { title: "Bend a ribbon", file: src/sky.js, symbol: ribbon }
readonly: ["preview.js"]
preview: preview.js
needs: ["m18/l10-weather"]
---

Write three functions in `src/sky.js`. The stage calls the first two when time passes. It calls the third while drawing the sky.

### 1. Pick the signal · `target(combo, chain)`

Return the larger of the two counter pressures.

### 2. Ease the transition · `follow(current, goal, dt)`

Use a half-life of **400 ms** for a rise and **900 ms** for a fall. Keep the fraction `.5 ** (dt / halfLife)` of the gap. At zero or negative `dt`, keep the current value. Don't round.

### 3. Bend a ribbon · `ribbon(x, time, heat, layer)`

Return a fraction of the sky's height. Here `time` is in **seconds**, `x` runs from 0 to 1 and `heat` is the smoothed value.

- Start at `.60 + layer * .08`.
- Add a broad wave of `.12 * Math.sin(7 * x + time + layer)`.
- Add a ripple of `.045 * Math.sin(21 * x - 1.6 * time)`.
- Subtract `.16 * heat` to lift the curtain as the stage heats up.

Start **Break** with a chain of 30. Give the sky a couple of seconds to catch up before you drop. The clear breaks the chain. The combo may still supply a smaller target.

## Hints

### Both streaks affect the sky

Use `Math.max` on the two results of `pressure`. You don’t need to add them.

### Cooling takes the wrong path

Subtract the gap left from the goal. A negative gap works with the same formula.

### The aurora flickers too fast

Keep the time units straight. The painter already converts its clock to seconds. Each sine takes one complete angle expression.
