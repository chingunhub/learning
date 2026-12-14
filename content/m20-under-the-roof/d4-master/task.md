---
title: "Drill: give Master a reason to turn"
kind: forge
workspace: rivals
env: node
summary: "Write a stable selector and give Master a preference for difficult clears that fades under pressure."
focus: ["src/master.js"]
parts:
  - { title: "Compare the offers", file: src/master.js, symbol: bestOf }
  - { title: "Price a stack", file: src/master.js, symbol: stackValue }
  - { title: "Reward a spin", file: src/master.js, symbol: masterValue }
readonly: ["preview.js"]
preview: preview.js
needs: ["m20/l4-master"]
---

Write the three exports in `src/master.js`. These are our starting weights for a game design experiment. Use them for the checks so you can reproduce the decisions in later lessons.

### 1. Compare the offers

`bestOf(list, rate)` calls `rate(offer)` once per offer. Return a **copy** of the strongest offer with its numeric `value` attached. The first wins ties. Return `null` on an empty list. Never write to the offers or reorder the input list.

### 2. Price a stack

`stackValue(offer)` reads `offer.stats` and the result of the move. Add the entries in this table.

| Fact | Weight |
| --- | ---: |
| Each cleared row | +8 |
| Each unit of total height | −0.45 |
| Each hole | −7 |
| Each unit of bumpiness | −0.4 |
| Each unit of danger **squared** | −4 |
| A perfect clear | +120 |

Danger is how far the **tallest** column rises above 12, at least zero.

### 3. Reward a spin

`masterValue(offer, chain = 0)` starts with `stackValue`. Add 10 for `difficult`. For a spin that clears at least one row, also add 11 for a full spin or 3 for a mini, plus 6 if the piece is T. On an ordinary clear subtract twice the current chain, counting at most six links. No rows means no chain penalty.

## Try it in Play

Inspect **Pocket T**. Why does a move that leaves a hole win? Compare the number for the T triple with a different route. Push the B2B slider past six. Which numbers stop changing?

## Hints

### Even a bad move can be the best

Check `best === null` before comparing numbers. Evaluate each candidate once, then keep `{ ...offer, value }` if it wins.

### The bot fears the wrong height

`Math.max(...heights)` finds the single tallest column. `height` is the sum of all the columns.

### The spin bonus seems too small

The difficult reward and spin reward can both apply. Include T's bonus only inside the spin-clear branch.
