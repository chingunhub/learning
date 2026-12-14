---
title: "Search the buttons, including the last turn"
minutes: 14
---

One solver reports six possible landings so far. It has just reached the floor with the T balanced on its side, right beside the opening.

Should it stop exploring that piece?

## A lock is a choice

If you finished [the CPU route finder](/learn/m11/l4-reachable-drops), you already know how much a search can discover with Left, Right and a turn. This time our output has to explain **how** each piece got there. A full spin and an ordinary arrival can earn different verdicts.

Advance the search through T pocket one layer at a time. Look for the slide on layer 2. Before advancing to 3, predict which button will unlock a double. Try the rule that stops at the floor.

```viz replay-find-a-route
{}
```

At the floor, record a possible landing. Then keep looking for children. S slides without locking, so C can still rotate under the lip. Replaying `CSCX` is a short proof that the double is real.

## Visit by distance from the start

A **breadth-first search** first visits the starting pose, then all poses one input away, then two, and so on. A queue gives you that order. Add new work at the back and keep an index into the front. JavaScript lets the array grow while you walk it.

```js trace
const queue = [2];
const seen = new Set(queue);
for (let head = 0; head < queue.length; head++) {
  const column = queue[head];
  console.log(column, queue.length - head - 1);
  for (const next of [column - 1, column + 1]) {
    if (next < 0 || next > 4 || seen.has(next)) continue;
    seen.add(next);
    queue.push(next);
  }
}
```

Step through the first three visits. Both neighbours lead back to column two. Marking a position as soon as you add it prevents the queue from growing forever.

## Decide what counts as the same

The real node includes a piece, two flags and a path. Use the row, column, rotation and whether the last successful movement was a turn or a kick. Those facts can affect scoring. The well and piece type stay fixed for this call.

Leave `path` out of the key. Going Left, Right, Left, Right produces endlessly many strings even on an empty well. A string built from a few fixed fields works well here. A new array on each visit would put a fresh reference in your Set every time.

```quiz
Q: Why keep the last-turn flag in a pose key even when the cells already match?
- [x] It can affect the spin judgement
- [ ] It makes every path a new state
- [ ] It changes the colour of the piece
> Two arrivals can look the same but carry different evidence into the final lock.
```

## Keep a second collection for answers

`seen` tracks the work. A separate Map keeps the first result for each landing id. The supplied `landing` returns a path ending in X, the cleared board and a note. It can replace a final straight descent with a hard drop. A turn at rest stays in the path.

Keep expanding until the queue empties. With our button order the T pocket search reaches 38 distinct landings. In the workshop replay the double. Then try one of the singles. The numbers in the dropdown are claims you can now check for yourself.
