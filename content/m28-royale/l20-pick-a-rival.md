---
title: "Who gets the next attack?"
minutes: 13
---

In a duel the destination was always `1 - i`. In a room of seven, should all seven boards receive a copy of a four-line attack?

In this arena an attack has **one** destination. Four outgoing lines stay four. Now we have a game design question. Do we chase the strongest player, return fire, spread the pressure or leave it to the clock?

```viz aim
{}
```

## Build a fair tie-breaker before choosing a score

Imagine every bot starts with zero lines sent. A loop from index zero picks the first available rival, so most attacks go to the same unlucky player.

Walk clockwise instead. Starting at your own index plus one, wrap around the end with `%`. Leave out anyone eliminated. After three placements, rotate this list by one. After another three, rotate again.

If you have indexed seats A through E and C is out, B sees D, E, A. On the fourth piece it sees E, A, D. Check whether your code agrees.

## Separate eligibility from preference

Use the same legal order for all four styles. A pin is an explicit ID and beats a preference if the pinned opponent is still available.

- **Cycle** accepts the first legal rival.
- **Leader** scores lifetime rows sent.
- **Spread** prefers the shortest queue of incoming rows.
- **Return** adds up outstanding rows that each rival sent to **you**.

```quiz
Q: Perfect sent you two packets of five each. Master sent one of seven. Who wins Return?
- [x] Perfect
- [ ] Master
- [ ] Whichever packet arrived last
> Count rows, not the largest packet or the number of packets. Pieces of one attack can travel separately.
```

You can turn every preference into a “largest wins” comparison. Negate the amount for Spread. Replace the current winner only on a strictly better score to keep the rotating order for ties.

The rotating order put E first. Trace the comparison that stole the tie.

```js trace
const candidates = [
  { seat: "E", sent: 12 },
  { seat: "A", sent: 12 },
  { seat: "D", sent: 8 }
];
let leader = candidates[0];
for (const rival of candidates) {
  if (rival.sent >= leader.sent) leader = rival;
}
console.log(leader.seat);
```

Make the smallest change that preserves E's place. Check it again with D on 13.

## Resolve late

An opponent can disappear while a worker is still searching. Choose the target at settlement time. If it disappears **during the same frame**, our frame rule drops the delivery. We never send a duplicate to somebody else.

Test the policies in Play. Pin the last seat, eliminate it and check that automatic targeting recovers.
