---
title: "Who won the experiment?"
minutes: 14
---

If I give Master a second to think, and let Speed Demon place as many pieces as it can in the same second, which bot is better?

That sounds like a sensible question for a **battle**. For an experiment on decisions, it's a mess. Faster hardware changes the number of turns. A busy browser tab can change our result.

## Fix the opportunity

Give each bot its own game with its **own** random generator, all starting from the same seed. A round means every surviving bot gets exactly one placement. Stop at a fixed number of rounds. The games use the same stream of pieces even if their hold decisions leave them at different places in the stream.

Here's an actual run from the reference players with seed 4. Pick a winner before switching the measure.

```viz contest
{}
```

There are several honest answers here. A bot with great spin numbers can be terrible at building a particular kind of combo. And the two bots with identical totals could disagree on their very next move.

## Count facts the game can prove

Save a value immediately before the move. Read it again afterwards. The difference tells you what happened **on this turn**.

```js trace
const game = { lines: 12 };
const sameObject = game;
const before = game.lines;
game.lines += 2;
console.log(game.lines - before, game.lines - sameObject.lines);
```

Watch both differences. A game object continues to change. A number read from that game remembers the moment you took the measurement.

Our engine also keeps a spin count. A spin with no clear is interesting, but it isn't a spin clear. Check both differences. An empty grid at the start of a match isn't a perfect clear either.

A high-water mark needs no history array. `Math.max(previousBest, current)` is enough. Remember how happy we were to see a chain break with a great effect? It would be a shame if that were the moment we forgot its length.

## Let the viewer ask again

The viewer lets you change what wins after the games finish. Since a sorted array is just a way of looking at the players, keep the original order for the next round of turns.

```quiz
Q: Why give the bots independent generators when the starting seed is the same?
- [ ] A generator cannot draw the same number twice
- [x] An extra draw by one bot would otherwise move another bot's queue
- [ ] Independent generators force everyone to hold at the same time
> Separate generators give each player its own cursor in the same stream.
```

## One seed can flatter a bot

Measure several seeds. Write down the result you care about **before** tuning weights. Keep a few seeds apart until you've finished tuning. Otherwise you may build a great answer to a few known problems.

Before we put these rivals in a live match, look closely at the spin column. Can Master top it by farming mini singles? How often do you see him build a triple without a prepared board? Let's give him a harder test.

```checkpoint
Q: Your route reaches the right three-row cavity. The final input that placed the T was a slide. What does that imply for the payoff?
L: m23/l15-blueprint
- [x] The final board alone cannot certify a spin
- [ ] A correct cavity always scores a spin
- [ ] Changing the evaluation weights will restore the spin
> The score depends on movement history as well as the final cells. Replay the route through the same engine that judges a human.
---
Q: A wall is almost finished. Two strategies keep changing places by a tiny amount after every move. What would help the bot finish a plan?
L: m23/l16-adaptive
- [x] Require a meaningful advantage or some time in the current style
- [ ] Forget the old style before every placement
- [ ] Use the longer route to break every tie
> A little resistance to switching stops small fluctuations wasting a setup. Real danger can still justify an immediate change.
---
Q: A faster search wins a benchmark on one empty board. What should we compare before calling the shortcut safe?
L: m23/l17-skyline
- [x] Reachable outcomes and scored routes on a range of boards
- [ ] Only the fastest time in the run
- [ ] Only the number of bots in the match
> A search can get faster by skipping a valuable landing. Compare its answers as well as its cost.
```
