---
title: "Did the bots really learn?"
minutes: 13
---

Your bot calls the move a triple. Five turns later, did it spin?

The temptation is to count the word `'triple'` in the decision log. That can count a single good setup five times. A garbage rise or a new opportunity might also cancel it completely.

## Measure the outcome

Take a picture before each placement. Save the old line count. Play **one** turn, then read the difference. Reconstruct the spin from the inputs using `trace`.

Watch out for hold. When the first command is `'hold'`, the piece to trace is the one that came **out** of hold or from the queue. The old starting T might spend the entire turn in the box.

### Win more often and get worse on average

Imagine four seeds. For each one, subtract the old spin count from the new one. Before running this code, decide whether you'd ship the change.

```js trace
const changes = [1, 1, -5, 0];
const wins = changes.filter(n => n > 0).length;
const losses = changes.filter(n => n < 0).length;
const mean = changes.reduce((sum, n) => sum + n, 0) / changes.length;
console.log(wins, losses, mean);
```

The sign of each difference measures how often a change helped. The size measures how much. A single large loss can point to the most informative replay in the entire batch. Change −5 to −1 and decide whether your answer changes.

## Take a prediction seriously

Here are real samples from the reference implementations. Both versions received seeds 101 through 124, with up to 48 turns on each. These are solo runs with no incoming garbage.

Look at Master on seed **103**. On turn 45, choose **Before**. Where could the T fit? Switch to **Landing** to check the four white outlines, then **After** to see the remaining stack.

```viz rematchResults
{}
```

**First split** finds the first difference in hold, placement or spin. How many turns before the triple did the two boards start to differ? Choose **Highlight** to jump between the dots above the slider.

Both boards zoom together. For a low stack, the replay leaves out empty rows at the top. The number above each board tracks your selected measurement so far.

Try **Speed Demon** and **Locks**. Each side could play 24 × 48 = 1,152 turns. Seed 124 explains a one-turn difference between them. Why are *both* totals below 1,152? Inspect the last turn on seed 117.

Compare Perfect's clears with its best back-to-back streaks. The change would be exciting in a perfect-clear challenge. In a battle that pays for long chains, it needs a second look.

A total asks “how many?” The sign of each paired difference asks “how often did we do better?” One unusually good seed can dominate the first and have little effect on the second. Both can be useful.

```quiz
Q: The revised bot has more clears in total but loses on most paired seeds. What should you inspect first?
- [x] The size of the gains on the few winning seeds
- [ ] Whether the word 'solve' appeared in each log
- [ ] The colour of the pieces
> A few large gains can outweigh many small losses. Replaying one of those seeds helps explain why.
```

## Now run your own bots

Start with **Master**, seed **4**. In the reference run, the revised bot makes a triple on turn 22. Select turn 17 and follow how it uses the first T. If yours chooses differently, find the earliest turn where they diverge.

Change the measure after the run, without making the bots play again. Inspect the timing too. The viewer times a decision, the actual move and its verification. Timing depends on your machine and what else it's doing.

Try a fresh range of seeds. If you use that range to tune the weights, set aside another range for your next test. That's the difference between making a better bot and getting good at the exam.

You now have seven opponents and a way to challenge your own guesses about them. The next question is what happens when they send each other garbage **while** they're thinking.

```checkpoint
Q: A move completes a roof but fills the only opening the T would descend through. What would a test that counts only filled cells miss?
L: m30/l24-pocket
- [x] The required empty space
- [ ] The score already earned
- [ ] The current piece colour
> The pocket includes air that must still be available. More occupied cells can make a setup worse.
---
Q: A beam retains six boards at each depth. Its final list has no legal T triple. What did the experiment rule out?
L: m30/l25-chase
- [x] A finish among the routes it actually checked
- [ ] Every possible finish at this depth
- [ ] Every possible finish with this bag
> A promising line may have been discarded earlier. A bounded search can find a real route without proving that none exists.
---
Q: One policy won nine of ten paired runs. The tenth ran at twice the piece rate by mistake. How should you repair the study?
L: m30/l27-rematch
- [x] Rerun that pair under matching conditions
- [ ] Discard every loss
- [ ] Double the other player's score
> Use the same seed, speed and stopping rule on both sides of the comparison. Then keep the result, even if it surprises you.
```
