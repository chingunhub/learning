---
title: "Seven bots on a small machine"
minutes: 19
---

You run the duel on a powerful desktop. Each decision feels cheap. Someone tries the same game on an older laptop. All seven bots decide on the first frame, and the first keypress appears to vanish.

How fast does a search need to be?

## Ask two different questions

- How long until **all** seven decisions are ready?
- During that time, what's the longest gap between opportunities to draw a frame?

If a search takes just 6 ms, seven in a row still take 42 ms. A display refreshing 60 times per second has about 16.7 ms between refreshes. The browser has other work too.

Try changing the number of workers. These are made-up durations, so you can calculate the answer first.

```viz lanes
{}
```

## Give a worker more than one job

Starting a worker has a cost. Create a small set once and give each worker one job at a time. Each lane remembers what it's doing. The queue remembers what everybody needs. Whenever work arrives or a reply comes back, check the free lanes.

Suppose a worker returns a valid ticket for an abandoned seat. The queue should reject that result. **The worker is free anyway.** Give it another job. A duplicate for a *different* ticket, on the other hand, must never free a busy lane.

```quiz
Q: Four lanes run 2, 2, 2 and 24 ms jobs. There's nothing else waiting. What would a fifth lane save on this batch?
- [ ] It halves the longest job
- [x] Nothing, the 24 ms search is already running
- [ ] Exactly one frame
> One worker owns one whole search. Extra workers can't divide a single decision for us.
```

## A hint, then an experiment

The browser's [hardwareConcurrency](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/hardwareConcurrency) is a hint about available logical processors. It can't tell us how busy they are. We'll reserve one where possible and cap the suggestion at four. The user can override it.

In **Play**, time the same seven specialists on three boards. Try the main thread and then two workers. Repeat both. Worker startup and copying count toward the result. The gap is measured between animation callbacks. A background tab, a debugger or a busy computer can all change it.

A result with *longer total time and smoother animation* can still be a win. Look for the smallest pool that gives you good responsiveness. This way Perfect gets the same search as in a duel.

### Estimate the wait

Try a paper model before measuring a real browser. Each number is a job's cost in milliseconds. The next job always goes to the first worker that's free. How close can we get to half the total time?

```js trace
const jobs = [8, 8, 8, 40, 1, 1, 1];
const freeAt = [0, 0];
for (const cost of jobs) {
  const worker = freeAt.indexOf(Math.min(...freeAt));
  freeAt[worker] += cost;
}
console.log("All replies in", Math.max(...freeAt));
```

Move 40 to the front, then add a third worker. A long search can dominate the finish even when most workers are idle. This model leaves out the cost of starting workers and copying messages.

## Own the lifetime

Resetting a match should release all its workers. If construction fails halfway through, release the ones that did start. A worker throwing in a search should stop the experiment with a useful error. Otherwise the missing answer just looks like one very slow CPU.
