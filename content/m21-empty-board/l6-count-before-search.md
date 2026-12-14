---
title: "Perfect starts by counting"
minutes: 9
---

Perfect has a peculiar habit. Hand it a board and it counts the blocks. It might not even look at the next piece.

Take a well with twelve occupied cells. A new piece brings four more. Every row you clear takes ten away. Could you reach zero on the very next turn?

```js trace
const cells = 12;
for (let pieces = 1; pieces <= 7; pieces++) {
  const after = cells + 4 * pieces;
  console.log(pieces, after, after % 10);
}
```

Circle the trials with no remainder. Try a count of 13 instead. Can adding an even number of blocks ever turn an odd total into a multiple of ten?

## Keep the units straight

Each offer in the last part locks all four cells inside the well. We're studying a quiet interval with no incoming garbage. The only ways to change the cell count are a placement and a clear.

**Starting cells + four times the number of placements = ten times the number of cleared rows.**

Drag the turn count. Then edit the board. Can you make two different numbers of turns possible within the same ten-turn window?

```viz area
{}
```

## There's one more way to say no

Imagine six blocks scattered across six different rows. One more piece would give you ten cells, exactly one row's worth. But every occupied row has to disappear at least once. There's no way to clear six different rows with ten cells.

Count **occupied rows**. Don't simply use the tallest column. You can have an empty row below a filled one in a constructed board. Clearing the occupied rows can still remove every block without having to complete the empty ones.

```quiz
Q: You have 12 cells in two rows. Which lengths survive the counting test in the next seven placements?
- [ ] Only two
- [x] Two and seven
- [ ] One, three and five
> Twelve plus eight gives twenty. Another five placements add twenty cells. Both totals can be removed in whole rows.
```

## A necessary condition

Surviving the test means **maybe**. Three O pieces can finish a six-by-two rectangle. Try J, L and T in the same area. Counting can't see the difference. The next drill searches the shapes.

Eliminating a branch before you generate its children is called **pruning**. A cheap test here can save thousands of measurements further down the tree.
