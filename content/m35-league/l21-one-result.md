---
title: "A result should count once"
minutes: 12
---

Suppose two beginners meet at 1000. They draw. Suppose one of them plays someone rated 1400 and draws again. Should those draws mean the same thing?

## Predict a share of a point

Give a win 1, a draw ½ and a loss 0. A player's **expected score** is the average share we'd predict for them before they play. Our class uses a simple [Elo model](https://en.wikipedia.org/wiki/Elo_rating_system#Mathematical_details).

```js trace
const a = 1100;
const b = 1300;
const difference = (b - a) / 400;
const expected = 1 / (1 + 10 ** difference);
console.log("Expected share", expected);
```

Give A the stronger rating instead. At what gap does A expect half the point?

Equal ratings give `1 / (1 + 1)`, or ½. If B is 400 points stronger, A's share drops to `1 / 11`. This is an estimate for a whole point that can be split in a draw.

```viz eloShift
{}
```

Give the lower-rated player a win. Swap the same two ratings and try a loss. Compare the changes. Try to earn points with **a draw**.

## Move one amount

A change is proportional to the surprise. We choose a factor of 32 for a small classroom ladder.

```js
const raw = 32 * (actual - expected);
```

Calculate the amount once, round its **magnitude**, then restore its sign. Add it to A and subtract it from B. The sum stays the same. Rounding the two sides separately can give surprising results because JavaScript rounds a tie toward the higher number.

### A point out of thin air

Try paying one side and charging the other with these two rounded amounts. Did the leaderboard grow?

```js trace
const raw = 5.5;
const gain = Math.round(raw);
const loss = Math.round(-raw);
console.log(gain, loss, gain + loss);
```

Compute `loss` from the rounded gain. Now try a draw between evenly matched players with `raw = 0`.

## One match, one decision

The venue calls finish on a top-out, a concession or a timeout. What if two notifications arrive for one round? An operation is called **idempotent** when repeating it has no additional effect. Put a mark on the room after validating everything and before applying the change. A second call sees the mark.

This protects a running room inside one Node process. For the class the supplied host saves both players and the result together in one local book. The mark by itself couldn't settle duplicate requests to two independent servers.

```quiz
Q: A is rated 1000. B is rated 1400. A draws. In which direction does A move?
- [x] Up, because 0.5 exceeds the predicted share
- [ ] Nowhere because it was a draw
- [ ] Down because A has the smaller rating
> The gap is about 0.409 points. Times 32, rounded, that moves 13 rating points to A.
```

Sign in with different names in two windows. Check **Ranked duel** in both. The host cannot change the preset in a rated game. Concede on one side, close the result, open League and look for your game. Play a casual match and check the numbers again.
