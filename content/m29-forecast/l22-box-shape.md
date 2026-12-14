---
title: "Build from the walls inward"
minutes: 17
---

Imagine the same two solid columns twice. Push them against the left wall and you have one big opening. Leave them in the middle and you have two smaller openings. What's the difference to the next I piece?

```viz boxGrade
{}
```

## Three questions about a column

- Does it contain anything? OR the rows together.
- Is it completely filled? AND **all rows in the target box** together.
- How many empty cells sit under something? Walk from the top. At each row, inspect `used & ~row` before adding this row to `used`.

If the stack has just two rows but you want to empty four, the other two rows are zeros. They're free space. They also mean you have no complete wall yet.

Counting set bits turns masks into measurements. The trick `n &= n - 1` turns off the lowest set bit. Try 12, then 8, then 0. It took two steps.

### Count without visiting ten columns

Subtracting one turns the lowest set bit off and all trailing zeros on. Compare the two values in binary, then check which bits survive their intersection.

```js trace
let n = 0b1100;
let count = 0;
while (n) {
  const previous = n - 1;
  n = n & previous;
  count++;
  console.log(n.toString(2), count);
}
```

Try `0b1000000001`. The bits are far apart. Does that make the loop run any longer? On the real board your masks are at most ten bits wide.

## Keep one choice from spending the whole search

For every real landing, score the box it leaves behind. Now let the best few branches spend the next piece. Keep the best few successors, and repeat.

This is a beam search again, with a twist. A branch can be reached twice, perhaps by two equally good routes. If duplicates take six of ten places in the beam, we're really considering five ideas at most.

```quiz
Q: Two packed states have the same rows and queue index, but only one has an I in hold. Can we merge them?
- [ ] Yes, they have identical spaces to fill
- [x] No, their next sets of moves can differ
> Put the hold, remaining height, index and masks in the identity of a branch.
```

## Which move do we send back?

Each forecast remembers the **real first move** that led to it. Choose the most promising future. Return that first move from the original offers. Even a perfect sketch of a later board can't tell us which key to press now unless we keep that link.

Use **Save a corner** in Play. Compare a greedy placement with a projection three turns ahead. Set the beam width to one. Is the first move different?
