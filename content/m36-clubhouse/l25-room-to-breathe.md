---
title: "Save up a short burst"
minutes: 10
---

Perfect clears a well. You type “wait”, “how”, “show me again”. Those three messages are very close together. A rule allowing only one post every two seconds would get in the way of an ordinary reaction.

But letting someone hold the send button forever is just as bad. We need a burst limit **and** a long-term pace.

## Spend time like credit

Picture a small bucket. Each second that passes tops it up. Every post consumes some credit. At most four posts fit at once.

We'll count in milliseconds. Each post costs 1,500. The bucket holds 6,000. Each elapsed millisecond adds exactly one unit, up to that ceiling. This is a **token bucket** with a very simple refill rate.

```viz creditPool
{}
```

Send four at once. Move time to 1,499 and try again. Now advance a single millisecond. A refused attempt shouldn't steal the progress you made toward the next post.

## You don't need a timer

Suppose we last looked at a bucket at 10,000 ms. The next message arrives at 12,500 ms. We know the entire refill without any intermediate updates.

```js trace
const capacity = 6000;
const before = { at: 100, credit: 0 };
for (const now of [1599, 1600, 50100]) {
  const elapsed = now - before.at;
  const available = Math.min(capacity, before.credit + elapsed);
  console.log(now, Math.floor(available / 1500));
}
```

Each read starts from the same empty bucket. How many posts could the last timestamp buy if we forgot the ceiling?

Return a fresh bucket including the new time even when the player has to wait. This keeps us from counting part of the interval twice.

## Decide whose clock

The server measures time. A player can't refill by moving the clock on their laptop. We also store the bucket **by profile**. Closing and reopening a socket should not restore a full burst.

The preview has a separate transport limit as well. This bucket handles how chat feels inside the classroom game.

```quiz
Q: You have 1,100 units. You try to send at the same instant. What remains?
- [ ] Zero units and a 1,500 ms wait
- [ ] 400 units and no wait
- [x] 1,100 units and a 400 ms wait
> A post costs the full price or nothing. The missing amount is also the wait in milliseconds.
```

In Play sign in, open Chat and send short lines in quick succession. The preview keeps the refused text ready for you. What happens to the next wait after a long silence?
