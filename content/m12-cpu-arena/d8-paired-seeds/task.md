---
title: "Drill: compare paired runs"
kind: forge
workspace: blockfall-cpu
env: node
summary: "Measure per-seed gains and expose the seed on which a change hurts most."
focus: ["src/compare.js","src/challenger.js"]
parts:
  - { title: "Pair the results", file: src/compare.js, symbol: compareTrials }
  - { title: "Tune the challenger", file: src/challenger.js, symbol: CHALLENGER }
readonly: ["preview.js"]
preview: preview.js
needs: ["m12/l8-paired-seeds","m12/l7-seeded-trials"]
---

### 1. Pair the results

Implement `compareTrials(baseline, challenger)` in `src/compare.js`. Each list contains at most one run per seed. Both batches used the same lock limit. Join by seed and include a pair only if both runs ended with `'limit'` or `'top-out'`.

| Field | Contract |
| --- | --- |
| `pairs` | In baseline order, one `{ seed, delta }` per matched pair. Delta is challenger lines minus baseline lines. |
| `wins`, `draws`, `losses` | Number of positive, zero, and negative deltas. |
| `meanDelta` | Sum of deltas divided by paired count. Use `null` for no data. |
| `worst` | The pair with the smallest signed delta. Keep the earliest baseline pair on a tie. Use `null` for no data. |
| `newTopOuts` | In baseline order, seeds where the original reached its limit and the challenger topped out. |

Keep the input lists intact. A batch containing only unmatched seeds reports no pairs. In the preview, press **Run next pair** for one seeded comparison. **Replay worst** rewinds the seed with the smallest gain. Use **Next lock** to find the first piece the two policies place differently. Before selecting the holdout set, note the mean and the worst seed. Both describe the weight change.

The replay follows the controls from each completed lock. Even a policy returning only `{ moves: ['drop'] }` gets a replay. If a trial stops early, use **Previous lock** to inspect its last placements and read the ending beneath the wells.

### 2. Tune the challenger

Open the other editable tab, `src/challenger.js`. It starts by tripling the cost of holes. Change one weight, run the four practice seeds, and predict a holdout result. The original policy stays available for comparison. The CPU in the final duel will use your challenger weights.

## Try it in play

After you’ve made your own prediction, **First change** jumps to the first pair of different boards in the selected replay. Step back once. If the wells were identical there, the next decision is the one to explain. Identical boards can still come from different inputs, so this is a board comparison.

## Hints

### Swapping the challenger order changes the report

Look up the revised record by `seed`. Array indices only describe completion order.

### A missing run looks like a draw

Skip the whole pair when either side is absent or interrupted. Count draws only for two real equal scores.

### The worst seed is never chosen when everything improves

Initialize worst to `null` and accept the first usable pair. The smallest positive gain is still the smallest gain.

### An impressive mean hides a top-out

Compare the ending labels separately from the score difference. A seed can appear in both wins and newTopOuts.
