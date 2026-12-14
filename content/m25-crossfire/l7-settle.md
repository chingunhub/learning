---
title: "What belongs to a player?"
minutes: 14
---

Think back to **Dig**. The moment a new row enters, the whole board moves. Doing that between a rotation and its kick would make your controls feel haunted.

Our solution is a small agreement. Store a promise immediately, but wait for a **quiet lock** to move the board. Quiet means that the piece locked without clearing anything.

## What happens on one turn?

Incoming rows have reached their deadline. Try a quiet lock, then undo and try a single. A single might send nothing at all. Is it useful?

```viz settle
{}
```

A clear buys another piece even when its attack is zero. That's enough time to reach an I in the forecast. If the next move pays for the queue, those incoming rows never touch the board.

## A seat around the table

So far a game owns its grid, piece, hold and random generator. To play a battle we'll put it inside a second object. Call that wrapper a **seat**. It holds what's particular to this match.

- An ID lets a packet remember who sent it.
- The pending queue belongs to the receiver.
- A separate random generator and previous gap belong to the receiver too.
- A few counters let us explain what happened at the end.

When a player takes eight rows, we'll send them as five with one gap and three with a new gap. Think about why we might prefer that over eight unrelated gaps or one perfectly straight tunnel.

### Where did the nine go?

A teammate updates a seat and leaves the scoreboard stuck on four. Inspect the object identities on either side of the second assignment.

```js trace
const seats = [{ id: 0, sent: 1 }, { id: 1, sent: 0 }];
let active = seats[0];
active.sent += 3;
active = { ...active, sent: 9 };
console.log(active.sent, seats[0].sent);
```

When you reassign `active`, the seat list still points at the first object. If you want the new object to become part of the match, which array slot needs updating?

```quiz
Q: We receive ten rows and cancel all of them before the first rise. Should our piece forecast have changed?
- [ ] Yes. We used two random numbers to choose the gaps
- [x] No. Only the separate generator for gaps advanced
> The piece generator must stay independent of the opponent's decisions.
```

## A deliberate boundary for mutation

The queue functions return snapshots. The game engine changes a live game. Somewhere we have to decide when to move from planning to commitment.

This is the job of `settle`. It asks for an attack receipt, pays the debt and installs the result in just one seat. It reports the unused attack. It still has no idea who the opponent is.
