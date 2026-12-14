---
title: "Build a roof for the next T"
minutes: 16
---

Give Master a T triple and it will take it. But who made the slot in the first place?

Look at the three bottom rows. The central shaft has a tiny bite out of its left wall. An I could go down the middle. A T could fit on paper. For a **full** spin we also need a roof. Let's try making one with a Z.

```viz overhang
{}
```

## A hole can be useful for exactly one turn

We charged seven points for a hole. A move that puts a cap over the shaft can add **four** of them. Removing the penalty everywhere would be a disaster. Even a stray hole ten rows down would become free.

Instead, make a temporary exception when you can show exactly how it pays off. Evaluate a second placement on a **copy** of the resulting position. Do you actually have the T? Can it reach its slot? Does it spin? How many lines clear? How big a mess will you be left with?

If the next turn can't answer those questions, the ugly roof should still look ugly.

## A cheap question and an expensive one

Counting unfinished rows is cheap. Searching for every way to place a T takes more work. Use the first question to decide when to ask the second.

Count rows with one to three gaps. At least two are needed for a double. Rows that are too empty can't be completed by a single T. Even two promising rows can be on opposite sides of the well. That's why we'll still replay the movement search before awarding anything.

```quiz
Q: Two rows are almost full. Is that enough to award a setup?
- [ ] Yes, because the next piece has four cells
- [x] No. You still need a reachable T and a full spin that clears both
- [ ] Yes, if the cap creates a new hole
> The cheap test can rule things out. It cannot prove a win.
```

## Spend four searches

We can try an idea from the first CPU's beam search. Sort the promising first placements by a quick estimate. Inspect only a short prefix.

For a double, try making one little overhang. For a triple, try covering a deep shaft. A guess that's wrong once in a while can still be useful if it's cheap and we check its work.

The important part is what happens when the budget runs out. We already have a perfectly legal decision from the last drill. Keep that decision unless a verified reply improves on it.

### How much evidence did we buy?

The list is in order from most promising to least. For this experiment the expensive answer has already been written down in `reply`. Imagine each inspection costs one ticket. What would a bot with one ticket conclude?

```js trace
const guesses = [
  { spot: 'wall', price: 9, reply: false },
  { spot: 'centre', price: 7, reply: true },
  { spot: 'edge', price: 5, reply: false },
];
const budget = 1;
const checked = guesses.slice(0, budget);
console.log(checked.find(g => g.reply)?.spot);
```

Now give it two. Improving the guess can help as much as buying another search. Switch the first two entries, set the budget back to one and run the comparison again.

## Give it an honest name

This bot can now plan a turn ahead. It can still miss a setup when the budget is too small. The next piece can change, too. An incoming row may move the whole slot. Save the reply to **explain** the plan. Run a fresh search when the next board arrives.

In the next part you'll meet a very different opponent. Perfect wants the last block gone. A missed solution there has a different meaning from a proof that none exists.

```checkpoint
Q: Two arrivals share row, column and rotation. What still has to happen on the second arrival?
L: m20/l2-two-keys
- [x] Test for an immediate lock with different spin evidence
- [ ] Erase the first route
- [ ] Queue the entire search again
> Movement can share a pose. An instant lock may have a different reward.
---
Q: Why might the new view after an offer be null?
L: m20/l3-offers
- [x] The visible queue is exhausted
- [ ] The new grid has no cells
- [ ] Hold was used
> A forecast needs a known next piece.
---
Q: Master creates a hole without earning any lines. What could justify it?
L: m20/l5-make-a-roof
- [ ] A good-looking roof alone
- [x] A reachable, better-scoring spin on a known next T
- [ ] Ignoring all holes for the rest of the match
> Look one step ahead, then compare the actual result with your immediate fallback.
```
