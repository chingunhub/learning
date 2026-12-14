---
title: "How can two bubbles touch?"
minutes: 11
---

A circle in every square makes a string of beads. The skin we'd like is a film. Two neighbouring blocks should flow into each other, even when they have different colours. Two blocks that touch only at the corner should stay separate. Otherwise the player sees a filled hole that the rules think is empty.

Let's move the drawing grid **half a cell to the right and half a cell down**. Now one drawing tile stretches between the centres of four neighbouring blocks.

## Four questions fit in one number

Which of the four centres contain a colour? Give each corner a weight. Add the weights of the occupied corners.

| Corner | Address | Weight |
| --- | --- | ---: |
| Top left | `[row][col]` | 1 |
| Top right | `[row][col + 1]` | 2 |
| Bottom left | `[row + 1][col]` | 4 |
| Bottom right | `[row + 1][col + 1]` | 8 |

All sixteen combinations have different totals. Two at the top give 3. A diagonal gives 9 or 6. A full tile gives 15. A number used to hold several yes/no answers is often called a **bit mask**. You can make this one with ordinary addition.

Switch on the two top corners. Now make a diagonal pair with the same number of filled corners. Study the gap in the centre.

```viz corners
```

```quiz
Q: Top right and bottom left are the only empty corners. What's the mask?
- [ ] 6
- [x] 9
- [ ] 12
> Top left contributes 1 and bottom right contributes 8. That's the diagonal that slopes down to the right.
```

## The tile at the edge

To draw the outer half of a bubble in column zero, you need the tile that starts at column −1. To draw its upper rim you need row −1. There is no such row in the array.

```js trace
const grid = [['S', 'L']];
const col = 0;
for (const row of [-1, 0, 1]) {
  const color = grid[row]?.[col] ?? null;
  console.log(row, color);
}
```

`?.` says to stop if the row is missing. `??` gives us `null` when nothing came back. That is exactly the value Blockfall already uses for open space.

Store **both** answers. The mask tells the next drill which outline to draw. The four colours tell the following one which colours to mix. If blue lands next to orange the film still joins.

## A pulse at lock

Give the film a brief light from within. A placement starts with a small pulse. A long hard drop starts with a brighter one. Borrow `strength` from the previous chapter and divide by its maximum of eight. Fade it to zero over 320 ms. It will be gone long before it can become a permanent outline.

In the drill you'll see white stitches where the film will join. Try to find a diagonal that never gets a stitch.
