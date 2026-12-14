---
title: "Drill: run a seeded trial"
kind: forge
workspace: blockfall-cpu
env: node
summary: "Drive a strategy through real turns and record where each run ends."
focus: ["src/trial.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m12/l7-seeded-trials","m11/l6-look-ahead"]
---

Implement `runTrial(seed, limit, decide)` in `src/trial.js`. Return `{ seed, placed, lines, end }`. The limit is a nonnegative integer. A zero budget returns immediately with zero placements, zero lines and `end: 'limit'`.

Create one game using `seededGame(seed)`. On each turn call `decide(readTurn(game))` exactly once. A plan supplies `moves`. Stop with `'no-plan'` for a missing plan (`null` or `undefined`).

Pass the controls to `playInputs(game, plan.moves)`. A refusal ends the trial with `'invalid'`, or `'top-out'` if a held piece failed to spawn. Count a successful lock, then check `game.over`. On a top-out, report it immediately. Once the budget is used, report `'limit'`. In every case read the line count from the actual game.

The preview replays a seed to the current number of locks. With **Greedy / center**, compare two strategies on the same deal. **Replay from one** lets you recover the first position that made their runs diverge.

## Try it in play

Use the lock slider to choose a stopping point. **Inject stop** makes the third decision return `null`. **Try invalid path** gives that decision a list without a drop. Both trials should stop at two successful locks for seed 42. Which field lets you tell them apart?

## Hints

### The same piece keeps coming back

Make one seeded game before the loop. Each turn must advance that same game.

### The strategy can see the whole bag

Pass `readTurn(game)` into `decide`. Only the runner needs the live engine.

### An illegal path consumed a turn

Increment `placed` only after `playInputs` returned true. A refused path may already have moved a piece but it did not lock it.

### The last reported line is missing

Use `game.lines` after the replay helper has settled the landing. Check the engine's over flag before declaring the budget exhausted.
