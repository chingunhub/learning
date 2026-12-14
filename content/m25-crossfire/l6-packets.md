---
title: "Catch an attack before it lands"
minutes: 13
---

Four rows are on the way to you. You earn six. Sending all six and taking all four is one possible design. We'll let you defend yourself first.

Spend four of the six on **cancellation**. Only two are left to send. The timing of that decision can save an otherwise hopeless game.

## A packet is a promise

The next three rows have a hole in column 2. Four more will follow with a hole in column 8. Storing only the number seven would lose information the board will need.

```js trace
const queue = [
  { from: 'Ada', lines: 3, gap: 2, at: 750 },
  { from: 'Bo',  lines: 4, gap: 8, at: 1200 }
];
const cut = queue.slice(1);
cut[0].lines -= 1;
console.log("Original", queue[1].lines);
```

A detour before we spend any attack. Did copying the array protect Bo's packet? Expand `cut` and `queue` and check the identity numbers on the packets. Try `structuredClone(queue.slice(1))`.

The field `at` is the earliest match time at which the packet can rise. Its promise is visible immediately. You can cancel it in flight.

Try cutting across the join. Spend five before the first packet lands. Which two rows survive?

```viz packets
{}
```

## Keep the oldest promise first

A queue works first in, first out. For cancellation, spend the smaller of the remaining attack and the current packet. If half the packet survives, keep the same hole, sender and timestamp.

For delivery, take only rows whose time has come. Stop at the cap, even if a larger pile is due. A player can still escape on the next piece.

## Two ways to catch a mistake

Before applying anything to the real board we can check our arithmetic.

```js
waiting(original) === cancelled + waiting(afterCancel)
attack === cancelled + outgoing
```

```quiz
Q: Nine rows are due, all with the same gap. We cancel one and apply a cap of six. What is left?
- [ ] Zero, since we processed that packet
- [x] Two rows in the original packet
- [ ] Three rows with a new gap
> Eight survived the cancellation. Six came in. The last two still belong to the same packet.
```

Keep the input untouched. Later, when we predict a network move and need to roll it back, we'll be very glad we have the original queue.
