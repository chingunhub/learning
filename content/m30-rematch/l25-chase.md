---
title: "Five placements before the spin"
minutes: 22
---

The first T is coming. Surely we should save it?

Try to spot **which** T clears the three lines in the run below. Watch the hold box when the second piece lands.

```viz tripleTrace
{}
```

The first T is building material. The second T cashes in. A bot with a short memory might save the first and never find the shape. A bot obsessed with empty holes might fill the shaft instead.

## Search across, then down

In the perfect-clear search, we followed a single branch deeply because the disappearing rows kept narrowing the space.

Here, pieces can go anywhere near the surface. A promise of thirty children per node becomes over twenty-four million at depth five. We'll use a **beam search**.

1. Keep all legal first offers that don't clear a line.
2. Score every surviving position at this depth. Test the strongest-looking **complete** shapes with the real spin search.
3. Sort the rest by pocket quality. Take only the best few distinct positions and expand them.
4. Repeat. Every child remembers its parent and which first offer started this branch.

The width limits **parents**, so width 14 can still produce hundreds of children for the next round. Discarding a good branch by accident is the price of the limit.

### The cost of one extra piece

Assume every position offers thirty children, with no duplicates. Compare the number of children an unrestricted search reaches at each depth with the number a beam of fourteen must **rank**.

```js trace
let full = 1;
let kept = 1;
for (let depth = 1; depth <= 5; depth++) {
  full *= 30;
  const ranked = kept * 30;
  kept = Math.min(14, ranked);
  console.log(depth, full, ranked, kept);
}
```

The beam retains only fourteen results, but still has to evaluate the children before choosing them. Double its width. What happens to that bill after the first layer?

## Can the T get here in time?

The preview pointer marks the next spawn. A T in hold is already close. A T deep in the queue needs that many intervening spawns. If hold is empty, we can skip one extra piece into it.

For the last build turn, ask `options` which pieces are actually playable now. With empty hold, a T just behind the next piece can still be played. A held T with no known next spawn is outside our forecast.

```quiz
Q: There's one build move left, the hold box is full of an O and the preview reads I, J, T. Can the final T fit in the remaining horizon?
- [ ] Yes. Swap out the I and play the J
- [x] No. Each build move advances the preview once in this case
> Exchanging the O for the I uses the O and leaves J next. Only the first use of an empty hold can consume the extra preview.
```

## Make the engine the referee

Convert the compact position to a normal grid. Ask for a T with a real input route ending in a **full** spin and the right line count. Refuse a finish that leaves too many buried holes.

The beam predicts how to get there. The test checks the last turn. In Play, the viewer also tries to reconstruct every approach move. Reduce **Build turns** from five to four. Can you still get a double? Why might the triple disappear?
