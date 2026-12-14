---
title: "Drill: pick a landing"
kind: forge
workspace: blockfall-cpu
env: node
summary: "Rank playable drops and give a seeded game its first CPU player."
focus: ["src/rank.js"]
readonly: ["preview.js","src/turn.js","src/straight.js"]
preview: preview.js
needs: ["m10/l3-choose-a-move","m10/l1-read-the-stack","m10/l2-try-a-landing"]
---

Implement `rankMoves(grid, candidates, weights = WEIGHTS)` in `src/rank.js`. A candidate is `{ piece, moves }`. Use your `simulateDrop` and `measure` functions on each candidate.

```js
value = weights.lines * cleared
      - weights.height * height
      - weights.holes * holes
      - weights.bumpiness * bumpiness;
```

Read the features **after** the clear. Discard a candidate whose simulation returns `null`. Return a new list sorted from highest to lowest value. Each entry keeps the moves and carries the simulated `piece`, `grid`, `cleared`, and `value`. Equal values keep their original order. An empty input returns an empty list.

The preview runs a real seeded game. **Next candidate** shows alternatives for the current piece. **Play best** commits the top choice. **Auto play** keeps placing pieces until you pause or the bot tops out. You can experiment with the default weights after checking the starting policy.

## Try it in play

Select **L puzzle**, a replay of the first 17 placements from seed 1. **Pick A** or **Pick B** before looking at the scores. The bot sees your weights, so changing the penalty for holes can change its answer. **Play my pick** commits the placement you chose, even if the CPU disagreed.

Now **Auto play** a few locks. **Take over** hands you the current piece. Use arrows to move and rotate, Z to turn left and Space to commit. **Undo** cancels uncommitted moves first, then backs up one lock at a time. **Hand back** lets the planner continue from your new stack. Undo replays the controls from the original seed, so even the future bag is back where it was.

## Hints

### Clears never look worthwhile

The cleared count is a reward and the board features are costs. Measure the simulated board after clearing.

### Every move gets the same value

Inspect which grid you pass to `measure` and use the `weights` argument in each term.

### The best move comes last

JavaScript sorts in ascending order with `(a, b) => a.value - b.value`. What subtraction puts the larger value first?

### Running it twice changes the outcome

Build new records for scoring. Equal values compare as zero. Avoid mutating the original candidates or their boards.
