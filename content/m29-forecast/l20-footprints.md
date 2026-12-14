---
title: "Fit a board in a handful of numbers"
minutes: 18
---

Our bots know how to solve a spin puzzle with a T ready to go. Do they know how to **make** that puzzle from an ordinary opening?

In test games I watched Master earn long back-to-back chains from mini singles. The “spin” counter looked impressive. I had to wait a long time for a T-spin triple. The metric was letting the bot get away with it.

One way to improve a bot is to give it enough time to think about several pieces. First, bring down the cost of imagining the second one.

## The well upside down

Remember `rowMask`? We used it to remember where we had already searched. Now we'll use it to *play*.

A ten-cell row fits into the low ten bits of an integer. The cell at column zero contributes 1. Column one contributes 2, then 4, then 8. A completely filled line is 1023. Keep the bottom row at index 0 so that adding height means pushing onto the end.

```viz footprints
{}
```

A warning for anyone staring at binary output. `(1).toString(2).padStart(10, '0')` puts the one at the **right**. We've chosen to draw column zero on the left. The number and its drawing run in opposite directions.

## A collision in one operation

Two masks overlap exactly when `a & b` is nonzero. Use `a | b` to join them. Try the bottom row 63 (the left six cells) and the long bar 960 (the right four). What happens to 1023?

We need one comparison per **piece row**, not one per well cell. Start with the piece's bottom just above the stack. Try one row lower. If any mask intersects its partner, stop. If it fits, repeat.

### A one-bit mistake

The same horizontal bar slides one column inward. The binary prefix `0b` lets us write the masks the way they look on paper. Which sample leaves an empty cell at the edge?

```js trace
const floor = 0b0000111111;
for (const piece of [0b1111000000, 0b0111100000]) {
  const overlap = floor & piece;
  const together = floor | piece;
  console.log(overlap, together.toString(2).padStart(10, '0'));
}
```

There are still ten blocks' worth of material. Only the overlap check tells you that two are trying to share a square. Joining masks alone can silently throw that evidence away.

## Pay once for rotations

A piece at the top of an empty well has only a few distinct shapes and columns. The long piece has seven horizontal positions and ten vertical ones. Its four orientations don't give 34 different landings.

Strip the blank matrix borders from each rotation. Let `used` be the bitwise OR of its rows. To find the first occupied column, you can walk powers of two until one intersects `used`. A shortcut for the same power of two is `used & -used`. Dividing **all** the rows by that value shifts them together. Multiplying by 2 then slides the whole silhouette right.

```quiz
Q: The two rows of a piece are 6 and 12. The shared left edge is worth 2. What is the normalised shape?
- [x] 3 and 6
- [ ] 3 and 3
- [ ] 6 and 6
> Moving each row independently would turn a zigzag into a square.
```

## What we deliberately lose

A drop with these masks has no kick history, input route or notion of the spawn lane. That's useful for forecasting. It would be a terrible way to decide whether a player just earned a spin. The first move in every plan will still come from our real reachability search.
