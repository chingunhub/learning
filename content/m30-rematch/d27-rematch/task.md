---
title: "Drill: run a fair rematch"
kind: forge
workspace: rivals
env: node
summary: "Compare two versions of the same specialist on paired seeds. Count the spins that actually landed and replay the evidence one input at a time."
focus: ["src/evidenceRun.js"]
parts:
  - { title: "Pair the runs", file: src/evidenceRun.js, symbol: pair }
  - { title: "Sample a turn", file: src/evidenceRun.js, symbol: sample }
  - { title: "Compare results", file: src/evidenceRun.js, symbol: compare }
readonly: ["preview.js","rematch.js","rematch.css"]
preview: preview.js
needs: ["m30/l27-rematch"]
---

Complete the comparison tools in `src/evidenceRun.js`. The viewer handles the clock, snapshots for display and the two code versions.

### 1. Pair the runs

`pair(face, seed)` returns two independent `entrant` objects with the same face and seed. Give both three extra counters starting at zero, `full`, `doubles` and `triples`. The original plays first and the revision second.

### 2. Sample a turn

- `sample(run, decide)` returns `null` for a player already out or a turn refused by `tick`. Call `tick` once with the supplied function for a live player.
- Beforehand, save `readTurn(run.game)` and lines. Afterwards, use `run.last.moves`, `turnOptions(before)` and `trace` to find the actual spin. Remove a leading hold from the trace, keeping it in the record.
- Count a full spin with a positive line difference in `full`. For a full spin by a T with two or three lines, also increment the matching counter. Leave the other statistics to `tick`.
- Return `{ before, moves, cleared, spin }`. Copy the array of inputs.

### 3. Compare results

`compare(pairs, key)` returns `{ wins, losses, draws, before, after }` for a numeric field on each player. Wins mean the revision did better on a seed. Before and after are independent totals, even for a peak statistic.

Run four seeds in Play. Look at the total for a peak statistic and the number of seeds that improved. Try to explain both results from the same set of replays.

Then select **101–124** to repeat the lesson experiment with your own code. Choose Master and T-spin triples. Can you find the exact input on seed 103 that finishes the triple? If your version chose differently, compare the two recordings from the first turn where they disagree.

## Hints

### The bags drift apart

Map over two positions and call `entrant` separately inside the callback. Two shallow copies of one game would share its random stream.

### Replaying a hold twice

`turnOptions(before)[Number(held)]` selects the branch. The same zero or one is how many leading moves to skip with `slice`.

### A tie disappears from my totals

Loop with `for (const [a,b] of pairs)`. Compare `b[key]` with `a[key]`. A tie contributes to both sums and one draw.
