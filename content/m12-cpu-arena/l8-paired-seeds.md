---
title: "Did the change help?"
minutes: 10
---

Suppose a higher price for holes gives you one spectacular game and two ugly ones. A single high score hides that trade. The trial runner gives you enough information to ask something more precise. On the **same bags with the same piece budget**, how did the revised strategy change the result?

## Match each seed before subtracting

| Seed | Original lines | Revised lines | Revised − original |
| ---: | ---: | ---: | ---: |
| 7 | 2 | 6 | +4 |
| 3 | 9 | 8 | −1 |
| 11 | 0 | 0 | 0 |

The mean difference is `(4 - 1 + 0) / 3 = 1` line. The change won once, lost once, and drew once. Seed 3 is the one to put back in the simulator if you want to learn why it failed. Sorting each strategy by its own score before subtracting would break the pairing.

A runner may return the batches in different orders. Use a `Map` keyed by the challenger's seed, then visit the original runs in their input order. Keeping that order is helpful when two seeds tie for the worst difference. You can reproduce which one the report will show.

### Zero lines still count

One seed ended with zero clears, another has no partner. Guess what the bot report would lose if we replaced `has` with a truth test on `get`.

```js trace
const revised = new Map([[3, 8], [7, 6], [11, 0]]);
for (const seed of [7, 11, 23]) {
  if (!revised.has(seed)) {
    console.log(seed, 'unpaired');
    continue;
  }
  console.log(seed, revised.get(seed));
}
```

`0` and `undefined` are both falsy. Checking membership keeps the loss in the report while setting the incomplete pair aside. Change the numeric key `7` in the map to the string `'7'`. This time the key looks right in a log but its type tells a different story.

## Look at survival too

A top-out is a completed observation. It records a real weakness, even if the bot scored more lines on its way out. An invalid input or absent plan is a broken run. Exclude that pair from the performance mean and repair the strategy. With zero usable pairs the mean is unknown.

Treat all three original runs as reaching the limit. The upper bar is the original, the lower one the revision. Change the revised run on seed 7 to a top-out. Now try **No plan** on that same run. Which change moves the mean? Can you make it unknown?

```viz trials
```

```quiz
Q: A revised bot clears two extra lines but tops out on a seed where the original reached the lock limit. How should it appear?
- [ ] Ignore the pair as a broken run
- [x] A positive line delta and a new top-out
- [ ] A draw because the two metrics disagree
> The line count and survival answer different questions. Keeping both lets you inspect the actual trade.
```

In the drill, the original uses your greedy weights and the challenger triples the price of holes. Use the four practice seeds to form a hypothesis. Predict the sign of the difference on the other group before switching to **Holdout seeds**. Once you tune against that second group, it becomes practice data too. A fresh group is the next honest check.

The preview starts both move generators at straight drops to isolate the weights. Your arena opponent can also tuck and look ahead. To measure that version, open `src/challenger.js` in the drill, import your planner, and change the shared `trialMove` function. Each side will still receive its own weight set.

```js
import { planTurn } from './plan.js';

export function trialMove(view, weights) {
  return planTurn(view, 3, weights);
}
```
