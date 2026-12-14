---
title: "Drill: give one engine four goals"
kind: forge
workspace: modes
engine: blockfall
libraries: { cpu: blockfall-cpu, rivals: rivals, studio: studio }
env: node
summary: "Write finish rules for Sprint, Blitz, Marathon and Free play. Put two endings on the same turn and decide which one counts."
focus: ["src/goals.js"]
parts:
  - { title: "Define the goals", file: src/goals.js, symbol: goals }
  - { title: "Decide when to stop", file: src/goals.js, symbol: finish }
  - { title: "Feed the meter", file: src/goals.js, symbol: progress }
readonly: ["preview.js","launch.js","src/field.js","src/valley.js","src/desk.js","src/desk.css","src/card.js","src/show.js","src/film.js","solo.js"]
preview: preview.js
needs: ["m24/l1-finish-line"]
---

### 1. Define the goals

In `src/goals.js` make four entries in the exported `goals` object.

| Key | Rule |
| --- | --- |
| `sprint` | 40 lines |
| `blitz` | 120000 ms |
| `marathon` | 150 lines |
| `free` | An empty object |

Use `{ lines: number }` or `{ ms: number }`, with only the property you need.

### 2. Decide when to stop

`finish(rule, run)` gets the rule object itself and a reading like `{ lines: 41, ms: 72000, score: 6800, over: false }`.

In order, return `'goal'` when a line target has been reached or crossed, `'time'` when a deadline has arrived or passed, `'out'` if the next spawn failed, or `null` while play continues. Don't change either object. The preview checks time before accepting a new move.

### 3. Feed the meter

`progress(rule, run)` returns the fraction completed, clamped to **0 through 1**. A rule without a target gives zero. Targets will always be positive.

## Try it in Play

Select **Sprint**, press **Near finish**, then **Drop**. Those two rows should end the race. Switch to **Blitz** and try **Last 3s**. The same move clears the same cells. What keeps the game going this time?

Use **Setup** for controls, effects and piece skin. The two-line rehearsal is separate from a full run.

## Hints

### A mode has no clock or target

The rule has one of two possible properties or neither. Reading a missing property returns `undefined`.

### A zero target ruins the progress bar

Check for a positive target before dividing. `run.lines / 0` isn't a useful fraction.

### The winning piece also tops out

Handle a winning move before testing `run.over`. Use `Math.max(0, Math.min(1, value))` to keep the bar inside the frame.
