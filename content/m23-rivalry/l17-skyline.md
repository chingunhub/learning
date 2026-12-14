---
title: "Stop exploring empty sky"
minutes: 15
---

A strong computer can hide a wasteful search. Ask seven bots to think at once, on a slower machine, and the empty part of the well becomes interesting.

The original breadth-first search tries to turn and slide at every height. In open air most of those poses tell us the same thing. Could we descend through the boring part once and start the search a little above the stack?

## Keep a margin for the box

Find the first row that contains a block. If there isn't one, pretend the floor is the first obstacle. Stop five rows earlier. Even the four-row box of the I has room to turn there with another row to spare.

Move the first obstacle. Watch the part of the well that still needs a search.

```viz skyline
{}
```

We'll only try this on a normal, unturned spawn in row zero. When the stack is high or we've taken over a piece partway down, we'll keep the full search. There's no claim that this trick works for every possible rotation system.

### Estimate the saving before measuring it

In a twenty-row well we know the highest occupied row as soon as we know the tallest column. Compute the distance we can jump through empty air.

```js trace
const heights = [0, 4, 11, 16, 19];
for (const height of heights) {
  const obstacle = 20 - height;
  const skipped = Math.max(0, obstacle - 5);
  console.log(height, skipped);
}
```

Pay attention to the two tallest stacks. Would you expect an early-game benchmark on empty boards to predict the bot's speed in a close finish?

## An answer still needs a route

Imagine a shortcut that finds a kick at row 17 and tells the actual game to try that turn at spawn. It just found a great placement and supplied unusable directions.

Prefix the route with one down input for every row you skipped. There's one other improvement. For **plain** locks we already know how to get short inputs from the fast straight-drop generator. Index those by their four cells. Keep the complete short record, including its own final pose. For a spin, keep the evidence you searched for.

```quiz
Q: A straight drop and a kick occupy the same cells. Which answer can the straight route replace without losing a reward?
- [x] A matching offer with spin equal to 'none'
- [ ] The spin offer, since the grid is identical
- [ ] Both, because the movement proof no longer matters
> A route has to reproduce the reward as well as the four occupied cells.
```

## A speed measurement needs a correctness check

The **Measure** button in this drill first compares the two sets of landing cells and spin kinds. An empty set or a difference stops the comparison. For matching sets, it alternates which search goes first. It skips the warm-up pair and reports the middle of nine samples.

Do this on a high stack and on an open one. Which benefits? Have you measured a faster function or a stronger player? The only way to answer the second question is to play games.

## One small budget per decision

Wrap the search in a function with a private counter. After the last expensive call, play straight drops. We can still take a legal turn. We may miss a spectacular one. Track how often it happened so that you can tell the difference.

The limit counts movement searches. It doesn't measure elapsed time or include every cheap forecast. A later course will move heavy planning work off the drawing thread.
