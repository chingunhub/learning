---
title: "How late was that move?"
minutes: 13
---

You press a key. Nothing happens for a little while. Was the server slow, did the message take a long time, or did the browser miss a frame?

We can't separate all of those yet. We can measure the journey there and back. That's the **round-trip time**, or RTT.

## One clock is enough

At the sender, write down `performance.now()` and a new number. Send only the number. When the server returns it, look up what you wrote and subtract it from the time on **that same clock**.

```js trace
const pending = new Map();
pending.set(42, 1980);
pending.set(43, 2030);
const elapsed = 2095 - pending.get(42);
pending.delete(42);
console.log(elapsed, pending.size);
```

Swap the two IDs in the lookups at the end. How much younger is the second ping?

If another ping went out in between, a single `lastSent` variable would have forgotten the first one. A Map can have several questions in flight.

```viz rttWire
{}
```

Your clock might say 2000 when the other window says 414. Each page gets its own time origin. We haven't asked them to synchronise. Even if they did, a 120 ms trip could involve 15 ms going out, 100 coming back and 5 spent handling the message.

## Describe the bumpy parts too

A connection that takes about 40 ms most of the time can still have a miserable second. Let's track the last nine completed trips.

- Sort **a copy** numerically. The median is the middle observation, or the mean of the two middle observations. One spike has little effect on it.
- Subtract the smallest from the largest. This range tells us how far apart the best and worst trips have been recently.
- Keep the original list in arrival order. The oldest measurement leaves next.

```quiz
Q: The last five round trips took 40, 42, 500, 44 and 45 ms. What would the player see?
- [x] A 44 ms median and a 460 ms range
- [ ] A 500 ms median and a 45 ms range
- [ ] A 42 ms median and a 40 ms range
> Sorted order is 40, 42, 44, 45, 500. The middle stays low, but the range tells a different story.
```

### Two bugs in one call

We should see a middle time of 42 and an oldest time of 80. Which answer survives?

```js trace
const trips = [80, 41, 120, 42, 39];
const sorted = trips.sort();
console.log("Middle", sorted[2]);
console.log("Oldest", trips[0]);
```

Fix the order with `.sort((a, b) => a - b)`. Then fix the history by copying the array **before** the sort.

## Test it

In Play, connect and try **10 pings**. Slide **One way** high for a moment and then bring it back down. We add that much waiting at both ends of the trip. The delay is deliberate. The rest of the timing comes from a real WebSocket.

Our small simulator preserves message order. An earlier delay can make later packets wait too. The next time a movement key feels late, you'll have a way to start investigating.
