---
title: "Who moved first?"
minutes: 15
---

Both players are about to send four lines. Player A's input arrives 3 ms before B's. If we update a board every time a message arrives, A gets a tiny but meaningful head start.

We can give the two players a shared rhythm instead.

## A fixed step

The game runs in 20 ms slices. Each slice is a **tick**. A timer tells us how much time has passed since the previous visit, and we put that time in a bucket.

Every time the bucket contains 20 ms, spend exactly 20 on one update of **both** boards. Carry the rest forward.

```viz tickShare
{}
```

Try adding 5, 5 and 95 ms. That's five updates with 5 ms still waiting. A variable timer can produce a stable sequence of game steps.

A shortcut for counting ticks on paper uses division and a remainder. Try replacing those three arrivals with a single 105 ms visit.

```js trace
let ticks = 0;
let rest = 0;
for (const ms of [5, 5, 95]) {
  const total = rest + ms;
  ticks += Math.floor(total / 20);
  rest = total % 20;
}
console.log(ticks, rest);
```

Now set `rest` to zero after each visit and compare the two schedules. In the real clock we have to **run** the update once for each tick we just counted.

## Spending a tick

The browser proposes keys. The server chooses one per seat, then hands the **pair** to `step` in `modes/duel.js`.

That function came from Game modes and battles. It collects both landings, resolves each player's existing garbage and only then sends new attacks. In Crossfire, both players already have a vertical I lined up. Press Drop in both seats before advancing the clock.

Both send four. Neither can cancel the other player's **new** attack in that same tick. Now reset, let A drop a tick earlier and watch B cancel A's incoming lines instead.

```quiz
Q: A timer fires after 39 ms. We already had 7 ms in the bucket. What do we spend?
- [ ] One tick and keep 26 ms
- [x] Two ticks and keep 6 ms
- [ ] One update of 46 ms
> Each tick costs exactly 20 ms. We keep spending until we can't afford another tick.
```

## Don't chase a stalled clock forever

Imagine the server wakes up after a very long delay. Simulating every missing tick in one callback can cause it to miss the next one too. We cap new elapsed time at 200 ms per visit.

That's a deliberate compromise. A long stall can slow down this local game. We won't let one late callback spend several seconds moving everyone's pieces before they get another chance to play.

In this drill you step a test match by hand. Later a server timer will call the exact same function continuously.
