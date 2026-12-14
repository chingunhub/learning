---
title: "The last board standing"
minutes: 16
---

The good news is that we have already written most of a battle royale. The duel expects a list of seats and accepts both a planner and a target selector. We wrote those two functions just in time.

We still have to decide something that affects every player. If two people go out together, who gets the better place?

```viz ties
{}
```

## Take attendance once

Seven players start a frame. Two go out. Each is beaten by exactly five survivors, so both get **sixth**. There is no separate seventh. The next elimination will be fifth, assuming just one goes out.

Assign places after `step` settles *every* board. Count the survivors, then stamp each new elimination with that count plus one. Stop the clock on those seats. Otherwise someone's rate of play will keep falling while they watch.

If the last two go out together, the same rule gives both first place. The whole match records a draw. If a single player survives, give that player first and stop their clock too.

## Don't remove a seat

When a seat drops out, leave it in the array. Messages, targets, animation state and the camera all share those indices. A worker might still be finishing a plan. The living checks you wrote will make that answer harmless.

```quiz
Q: The leftmost player loses. What happens to the old seat 4?
- [ ] It becomes seat 3 so the remaining boards stay together
- [x] Its index stays 4. The display can arrange boards however it wants
> A display position is temporary. An address used for routing should stay stable.
```

A message for Counter is in flight when Perfect loses. Where will it land?

```js trace
const roster = ["Master", "Perfect", "Counter", "Adaptive"];
const reply = { seat: 2, move: "hold" };
roster.splice(1, 1);
console.log("Driver", roster[reply.seat]);
```

Replace the splice with `roster[1] = null`. Check the driver again. A seat can be empty and still have an address.

## One keyboard

The camera may watch anyone. The driver is the only seat that receives your keyboard. Use -1 for a spectator. To change drivers, validate the destination **before** releasing the old one. `control` will release keys and invalidate old bets on the landing.

In this local game you can always hand control back. An online opponent would need different guarantees. That distinction will matter in the multiplayer course.

## Watch the experiment

Start with **Watch 7**, change the rates in Setup, and select a board. The bright rim marks its next target. Take over, click a rival to pin it and unpin to restore the policy. Try **7 + me** for an extra seat. Your board can lose while the match continues.

The other boards draw less often than the spotlight. They still use the same game rules and full decisions. Try reducing the worker count on a smaller machine before touching the strategies.
