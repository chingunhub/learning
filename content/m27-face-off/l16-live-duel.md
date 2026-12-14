---
title: "Run two clocks on one screen"
minutes: 18
---

You can already play one CPU for twelve pieces. You always get a turn. The bot always waits.

Give Perfect a short thinking time and yourself a long one. How many attacks can arrive while you're trying to find **one** good move?

```viz duelClock
{}
```

## One clock can run two players

Each route has its own deadlines in match time. A single tick advances `match.ms` by the elapsed time, then checks *every* seat. The fastest player can lock, start a new plan and lock again before a slower player moves once.

This is concurrency. The two seats make progress over the same interval. So far, just one JavaScript thread does all the thinking. Try watching two Perfect bots at high speed. A difficult search can still delay the drawing of the next frame. We'll measure that cost in the next chapter.

## Draw the boundary first

A player has 4 lines banked. The clock reads 4990. A 10 ms tick arrives with a hard drop.

Write down who gets the new clear. Does the bank grow? What if it's the opponent who also drops on that tick?

We use a half-open interval. A Zone with deadline 5000 includes 4999 and ends **before** the inputs at 5000. There are two batches.

1. Finish every expired Zone together. Invalidate those routes because thawing can move the falling piece. Exchange the released attacks.
2. Take one input per human and advance each CPU's own schedule. Collect all turns before calling `frame` again.

The distinction has consequences. A clear in the second batch can cancel the first batch's attack. Two attacks inside the *same* batch cross in flight. You implemented that rule in Crossfire.

```quiz
Q: The left bot has no plan yet. The right player presses Space. Whose turn must wait?
- [x] Only the bot waits for a decision
- [ ] Both must wait or the game will go out of sync
- [ ] Only the human waits because computers move first
> Both seats see the same match time. Progress on one board does not need a lock on the other.
```

### Share a clock

Use a tiny metronome instead of two entire engines. Before you step through it, predict how many times seat zero will play before seat one first gets a turn.

```js trace
const due = [200, 600];
const intervals = [200, 600];
for (let ms = 0; ms <= 1200; ms += 100) {
  for (let seat = 0; seat < due.length; seat++) {
    if (ms < due[seat]) continue;
    console.log(ms, seat);
    due[seat] += intervals[seat];
  }
}
```

Set the quicker interval and its first deadline to 300. Look at 600 ms. Both players are due on one tick. What could go wrong if we delivered the first attack right there inside the loop?

## Make the display a spectator

Return the results as receipts. A receipt keeps the timestamp and the original landing note along with the numbers `frame` calculated. The sounds, faces, flying pieces and packet trails read the receipts. None of them is responsible for raising garbage or deciding who won.

Try stepping through an attack with **+50 ms**. A packet travels for fifteen of those steps, then waits for a vulnerable landing. The camera can slow down without changing the rules.

## Chapter checkpoint

In Play, set **Crossfire** in Setup, switch to **Play CPU** first and compare your four-line clear with the rival's spin. Next try a regular match with different speeds, take the left seat for a few placements and hand it back. If you can explain a loss by reading the two boards and their incoming packets, you have a working battle game.

```checkpoint
Q: The coach recommends activation on the current board. Why can we keep the rest of the bot's route?
L: m27/l13-interrupt
- [x] Starting the Zone leaves the landing geometry intact
- [ ] Every bot ignores gravity even outside the Zone
- [ ] The route is guaranteed for every possible floor
> Activation stops the automatic timers. Releasing an existing bank can move the floor and calls for a fresh plan.
---
Q: A drop-only route and a long spin route both get 500 ms. How can the spectator see the spin without giving it a much slower piece rate?
L: m27/l14-rhythm
- [x] Divide movement time among the weighted commands of each route
- [ ] Wait 50 ms per command
- [ ] Save every command until the very last paint
> An arrival deadline keeps the two budgets comparable while reserving time for visible movement.
---
Q: A Zone expires at 5000 ms. A hard drop arrives on the tick that reaches 5000. Which board should receive the placement?
L: m27/l16-live-duel
- [x] The restored board after release
- [ ] The frozen bank before release
- [ ] Neither, because the input must be dropped
> The deadline is exclusive. Settle expirations together, then process this tick's commands.
```
