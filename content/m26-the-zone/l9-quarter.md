---
title: "Spend six lines to stop gravity"
minutes: 12
---

You're one row from the top. The next piece is a long bar. A double would get you out, if only you had time to think.

Press **V**.

Gravity stops. A piece touching the floor will wait. You can still turn, slide, hold, soft drop and hard drop. The match clock keeps running.

This is the first part of our version of the **Zone**. In the next three drills you'll freeze cleared lines beneath the stack, score a release and send it to another player. Start with the one thing the player needs before any of that. A choice about when to begin.

## A meter with change

Every six lines fills one quarter. Each full quarter buys five seconds. The meter holds at most 24 lines. Activating spends **all complete quarters** and saves the change.

Try starting on 5, 6 and 17 lines. What prevents a second press from buying the same time again?

```viz quarter
{}
```

## Two different clocks

An effect with five seconds left at activation should finish five seconds later, even on a machine that misses a few paints. Use elapsed match time, in milliseconds.

```js trace
const start = 8200;
const duration = 5000;
const until = start + duration;
for (const ms of [8200, 8280, 13199, 13200, 13420]) {
  const left = Math.max(0, until - ms);
  console.log(ms, left);
}
```

Delete a reading from the middle. Does the last positive reading move? Compare this with subtracting 16 every time you paint.

The outer clock belongs to the match. The deadline belongs to the effect. When we pause a local game, its match clock stops. When we activate the Zone, **only automatic falling and locking** stop.

```quiz
Q: At 8300 ms you spend 14 lines. What are the deadline and remaining charge?
- [ ] 13300 ms and 8 lines
- [x] 18300 ms and 2 lines
- [ ] 20000 ms and 0 lines
> Two complete quarters buy ten seconds. The extra two lines stay in the meter.
```

## Don't pay yourself

Rows cleared during the Zone build the current bank. They don't charge the next one. We also won't extend the deadline by asking to activate again. In the finished game, pressing V a second time will request an **early release**.
