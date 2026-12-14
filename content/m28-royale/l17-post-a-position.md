---
title: "A good answer to an old question"
minutes: 14
---

Perfect is thinking. You take over, spend the held piece and give it back. A moment later the reply arrives.

It's a brilliant plan. It's for the wrong piece.

## A copy can go stale

A Web Worker runs a separate JavaScript program. You can put the search there while the main thread paints your board and listens for input. The worker has its own global scope. It can't reach through the screen and move your piece.

Send it a message with `postMessage`. For our plain objects and arrays the browser makes an independent copy. It uses an algorithm called **structured clone**. A seat includes random number functions that can't make the trip. A position from `snapshot(seat)` can.

Which changes should force us to throw away the plan?

```viz message
{}
```

Our contract is a little more precise than “nothing changed”. New incoming garbage can make the advice less attractive. It doesn't move the current landing until we actually **apply** it. The bot can still complete a legal route. A floor change or a new driver invalidates the route itself.

### Try the trip without a worker

`structuredClone` uses the same copying rules we'll need for the message. Send a snapshot, then change the live board.

```js trace
const live = { version: 8, hold: "T", row: [0, 1, 0] };
const sent = structuredClone(live);
live.hold = "Z";
live.row[1] = 0;
live.version++;
console.log(sent.hold, sent.row, sent.version);
```

Try a spread copy `{ ...live }` instead. Which edit leaks through?

## Two numbers for two jobs

- **Version** belongs to the live position. `forget` increments it, including on takeover or release.
- **Ticket** belongs to one question we asked. If we replace a job, a duplicate reply for the old ticket should never be accepted.

Seat, ticket and version travel both ways. The worker returns only a pick and that address. The main thread has the final say. It checks the seat is still a live, idle CPU and all three parts match.

```quiz
Q: Ticket 9 for Master version 3 returns after play has moved to version 5. Which version should the worker write on the reply?
- [ ] 5, so the idea still gets a chance
- [x] 3, the version it actually evaluated
- [ ] Leave it out because we already know the bot
> A reply describes the input to the search. Only the owner of the live position knows whether to use it.
```

## Write both ends of a conversation

In `src/planner.js` you'll see `listen(self)`. In the worker, `self` is the global object. In the tests, we can pass an ordinary object with the same two methods of communicating. An incoming message arrives in `event.data`. Send a result with `port.postMessage(result)`.

Open **Play**, choose a three-second hold, send a question and take over. The delay is artificial. The worker, move search and rejection check all run for real.

For a second example, read [MDN's guide to workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers). Its [structured clone reference](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm) lists what can cross the boundary.
