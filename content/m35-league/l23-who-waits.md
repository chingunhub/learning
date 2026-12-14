---
title: "Fair opponents or short queues?"
minutes: 12
---

Three players are ready. The first has already waited five seconds. The other two arrived together with almost identical ratings.

Should we make the closest match we can find? Or take care of the person who has been here longest?

## Give the policy an order

We can decide this in two passes. Take the earliest player **who can be matched**. For that player, choose the closest rating allowed, breaking ties in queue order.

A queue with one person far ahead of everyone else shouldn't stop the whole line. If no one is a good match for the first player, try the next.

```viz searchBand
{}
```

Move the clock forwards. Predict the exact instant when two bands become wide enough. Try ignoring the oldest player's first choice. Who gets to play now?

## Both ranges count

A long wait makes our classroom league more flexible. Start with 50 rating points in either direction, add 50 every 1.5 seconds and open the range after 9 seconds. Those are game-design decisions. Different choices change who waits.

Hold the ratings still and advance just the ranges. One player has already waited six seconds when the other joins.

```js trace
const a = { rating: 1150 };
const b = { rating: 1000 };
const gap = Math.abs(a.rating - b.rating);
for (const [radiusA, radiusB] of [[250, 50], [300, 100], [350, 150]]) {
  const range = Math.min(radiusA, radiusB);
  console.log(range, gap <= range);
}
```

Try `Math.max`. Which player's patience made that first match possible?

Why the smaller range? A gap must fit **both** players' limits. Someone just joining the queue doesn't immediately face a vastly stronger player because that player has already waited a while.

## A timer can change the answer

Arrival isn't the only event that matters. With no new arrivals the bands can still cross. The host calls your search every quarter second while at least two ranked players are waiting. It removes a successful pair and uses the director to form a lobby. The ordinary casual line keeps its original behaviour.

This nested search is quadratic in the worst case. Our local lab admits at most twelve connections. A large service would have to think about grouping, work budgets and cancellations during the search.

```quiz
Q: One player has an open range. Another has just joined with a 50-point range. Their ratings differ by 100. Is this a match?
- [ ] Yes, one of them will play anyone
- [x] No, the newer player's range must also admit the gap
- [ ] No, a gap of 100 can never be accepted
> At 1.5 seconds the new player's range grows to 100. A fresh search can match them even without a new arrival.
```

Use two fresh profiles in **Play** to check the quick path. For a slower pairing, give one of them a few wins against the other. Watch the displayed range change before the next game. Keep the directory experiments for the next chapter, where players can decide who they want to play with.

```checkpoint
Q: A signature verified yesterday. What makes a new sign-in a different request today?
L: m35/l19-sign-the-request
- [x] Fresh server challenge bytes inside the signed message
- [ ] Re-encoding the old signature as text
- [ ] Changing the size of the browser window
> The proof covers a specific request. The server must issue and check a fresh challenge.
---
Q: Two registration requests both saw a free name before verifying their proofs. Which operation still needs to happen after the wait?
L: m35/l20-who-signed
- [x] Read the current owner again before committing
- [ ] Trust the earlier empty lookup
- [ ] Rename the player with the slower browser
> Another request can finish during an await. Keep the deciding read and write together in this one-process exercise.
---
Q: A finish callback runs twice for the same match. What prevents a second rating change while still allowing a rematch?
L: m35/l21-one-result
- [x] A record of results by match ID
- [ ] A permanent ban on scoring this pair again
- [ ] A check that both players still have equal ratings
> Individual games need distinct identities. The same match can return its old receipt even if a later match changed the ratings.
```
