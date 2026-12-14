---
title: "Drill: change a mind without losing a personality"
kind: forge
workspace: rivals
env: node
summary: "Let the same search help different specialists. Hold on to a forecast for one more turn and give it up if trouble arrives."
focus: ["src/expert.js"]
parts:
  - { title: "Protect a good move", file: src/expert.js, symbol: refine, cue: "Test the good-move" }
  - { title: "Revise by style", file: src/expert.js, symbol: refine, cue: "Revise only" }
  - { title: "Wrap the decision", file: src/expert.js, symbol: expert, cue: "Adjust patience" }
  - { title: "Keep the tactic", file: src/expert.js, symbol: expert, cue: "Save whether" }
readonly: ["preview.js"]
preview: preview.js
needs: ["m30/l26-commit"]
---

Write `refine(view, style, roots, pick)` and `expert(view, face, settings = {})`.

### 1. Protect a good move

Keep `pick` for a perfect clear or a full T-spin clearing at least two rows as Master, one for anyone else.

Use `view.room` if supplied, otherwise board height minus packed height. Keep `pick` below seven free rows, or when `incoming + 6 >= room` outside an active Zone. Missing incoming means zero.

### 2. Revise by style

- Perfect keeps an existing `finish`. Try `box`. A `solve` beats an opener. Keep `PCO` and `Grace` ahead of ordinary packing. Otherwise take the box plan if one exists.
- Master tries a triple of depth 5 and width 18, then a double of depth 4 and width 10.
- Speed keeps a four-line clear, otherwise tries a double of depth 3 and width 8.
- Always fall back to the original pick.

### 3. Wrap the decision

Call `choose` once with the original settings and a replacement `consider`. Use the style passed into the hook. If `settings.searches === 0` skip refinement. Call any original `settings.consider` last, passing it your resulting pick. Return its decision.

### 4. Keep the tactic

For Adaptive only, if `view.tactic?.pursue` was true, supply a copy of the tactic with age 0 to `choose`. If the returned plan has an `intent`, add a boolean `pursue` for the final reasons `solve`, `PCO`, `Grace`, `finish`, `triple` or `double`. Leave the caller's view and settings unchanged.

In Play, switch between the old move and the new one. Raise the incoming count until the long plan no longer wins.

## Hints

### When should I trust the current move?

Look for the cases that leave `pick` alone first. A small guard clause saves repeating a condition in each specialist.

### Which spin does Master try first?

Call `chase(view, roots, 3, 5, 18)` first for Master. The `??` operator can skip the second call entirely when the first succeeds.

### The custom decision never runs

Define a nested `consider` that closes over settings. In `{ ...settings, consider }` the last value wins. If you pass settings last by accident, the outside callback replaces your own.
