---
title: "Drill: give the bots a rhythm"
kind: forge
workspace: modes
env: node
summary: "Use a weighted timeline for real inputs. Let two rivals play at different speeds without making a spin take twenty times as long as a drop."
focus: ["src/rhythm.js"]
parts:
  - { title: "Budget one piece", file: src/rhythm.js, symbol: tempo }
  - { title: "Time the commands", file: src/rhythm.js, symbol: schedule }
readonly: ["preview.js"]
preview: preview.js
needs: ["m27/l14-rhythm"]
---

Write `tempo` and `schedule` in `src/rhythm.js`. Both are pure functions. No timers or browser calls.

### 1. Budget one piece

`tempo(base, style, roll)` returns a duration in milliseconds. Multiply `base` PPS by 1.18 for `'speed'`, 1.12 for `'wide'` and 1 for other styles. Clamp the resulting PPS between 0.5 and 5. Divide 1000 by that speed, then multiply the duration by `0.9 + 0.2 * roll`. The roll is supplied.

### 2. Time the commands

`schedule(moves, ms, duration)` returns an array of `{ key, at }` in input order. Start at absolute match time `ms`. Weight `'down'` as 1, `'drop'` as 4, everything else as 3.

Reserve 24 percent for thinking. The remaining 76 percent belongs to movement. For each command, include its own weight in the running total before calculating its time. Don't round the result. An empty route gives `[]`.

## Try it in Play

Compare the short **One square** and long **Hidden triple** routes. Choose the same specialist. Step to the last input. How far apart are the two scheduled finish times? In **Setup**, turn off quarter speed, then compare Adaptive on the opening and under pressure.

## Hints

### High PPS makes the bot slower

Compute an effective speed before turning it into a duration. Higher PPS means a shorter interval.

### Empty input sequences

A first pass can make the array of weights and add them up. Start `reduce` at zero so an empty route is harmless.

### The final drop is early

Update `spent` before evaluating `ms + duration * (0.24 + 0.76 * spent / total)`.
