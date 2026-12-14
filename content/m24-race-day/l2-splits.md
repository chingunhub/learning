---
title: "Are you really ahead?"
minutes: 11
---

You reach 19 lines at 39 seconds. Your best run reached 20 at 40 seconds. Are you a second ahead?

You haven't covered the same distance yet. We need a small piece of race timing called a **split**. In our game this is the elapsed time when you first reached a line count.

## Measure a crossing

Let's put checkpoints every four lines. Step through a run with different clear sizes. Some turns cross a checkpoint without landing on that exact number.

```viz splits
{}
```

If the old total is 7 and the new total is 11, did we cross the checkpoint at 8? Yes. What about a turn that starts at 8? It has already earned that one.

```js trace
const checkpoint = 8;
for (const [before, after] of [[7, 11], [8, 9], [6, 8]]) {
  const crossed = before < checkpoint && checkpoint <= after;
  console.log(before, after, crossed);
}
```

Our lower bound is **open**. The upper bound is **closed**. That's enough to record every crossing exactly once. Several checkpoints can even share the same time.

## Turn numbers into a race

Store `{ lines, ms }` for every crossing. Work backwards through this run until you find the most recent distance the other runner has reached too.

Subtract **their** time from **yours**. If they needed 46 seconds and you needed 43, you get −3000 ms. The negative number is good news.

```quiz
Q: Your latest split is 30 lines. The ghost only has times for 10, 20 and 40. You have all three earlier tens. Which checkpoint should you compare?
- [ ] 30 against 40
- [x] 20 against 20
- [ ] 30 against an invented average between 20 and 40
> Match the distance first. There is no need to guess how the other run went between samples.
```

## Speed has units

If you place 30 pieces in 15,000 ms, you played 0.002 pieces per millisecond. Multiply by 1000 for pieces per second, or **PPS**. Lines per minute (**LPM**) uses 60,000.

Use elapsed **play** time. Pausing for a cup of tea should change neither number. Keep the raw fractions. We'll round them only when we put them on the scoreboard.
