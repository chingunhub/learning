---
title: "Sixty frames, one question"
minutes: 14
---

Our match calls `ask` whenever an idle bot needs a plan. We might ask every frame for half a second. What happens if every single call starts another search?

In the best case we get thirty identical plans. In the worst, one fast caller crowds out all the other seats.

## Keep a place in line

A JavaScript `Map` is handy for two reasons. We can look up an entry using the seat's ID and we can visit entries in insertion order. Add a new job at the back. When the same question comes again, leave its place alone.

```viz dispatch
{}
```

Think of an entry as one of three states.

| State | Next operation | Action |
| --- | --- | --- |
| Waiting | `next()` | Send once |
| Sent | `finish(reply)` | Check the ticket and store the answer |
| Ready | `ask(seat)` | Remove and return the answer |

Which operation is allowed to move a piece? None. The match will use the result when it gets back to this seat.

## Never block paint waiting for a plan

`ask` has an immediate answer even if the worker is busy. It returns `undefined`. The next frame can check again.

Why bother keeping an explicit `ready` flag? The bot can return `null` when no placement exists. That answer matters. It's the difference between a loss and a board that hangs around forever.

```quiz
Q: The first request is still running. A second worker is free. What should next() do?
- [x] Skip the first job and find the oldest unsent live request
- [ ] Send the first request again to see who wins
- [ ] Wait until all earlier replies have arrived
> First in, first out applies to dispatch. An expensive search should never block every later reply.
```

## A small fairness rule

If a new version replaces an old entry, give it a fresh ticket. Call `delete` before `set` to place the replacement at the **back**. Updating a key already in a Map doesn't move it.

On **Play**, offer the whole roster twice, send two jobs, then return the newest one first. Try stealing Master's seat before his answer returns. A discarded reply should never undo Perfect's valid result.

Does job 3 stand in front of job 2? Add a `delete` before the last `set` and check the iteration order again.

```js trace
const jobs = new Map();
jobs.set("Master", 1);
jobs.set("Perfect", 2);
jobs.set("Master", 3);
console.log([...jobs.keys()]);
```
