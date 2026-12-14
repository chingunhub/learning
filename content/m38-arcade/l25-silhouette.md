---
title: "The shape at the landing"
minutes: 17
---

Leave your finger over the hard drop key for a moment. You have a bright piece in the air, a bright pile below and a hint of where they'll meet. How much of the hint do you really need to see?

Draw all the cell borders. Then remove the shared ones. Try a long bar, a bend and a square.

```viz ghost-stroke
{}
```

## A ghost is a prediction

The piece is four cells. The landing is four **other** cells at the same horizontal coordinates. We know the drop distance already. Add it to each row in a new array. If you change the real piece while drawing a prediction, the hint becomes a hard drop.

In this drill the caller hands you the landing cells. You can think about their outline without knowing gravity or rotation. That's a useful way to design a drawing function.

## From neighbours to exposed edges

Focus on the top edge of one cell. If another cell sits one row higher in the same column, that edge runs through the middle of our ghost. Leave it out.

```js trace
const cells = [{ col: 2, row: 3 }, { col: 2, row: 4 }];
for (const cell of cells) {
  const above = cells.some(other =>
    other.col === cell.col && other.row === cell.row - 1
  );
  console.log(cell.row, above ? 'inside' : 'draw the top');
}
```

Four cells mean at most sixteen neighbour questions. Checking a tiny array is fine. If you wanted to do the same for an entire region of the board you could build a `Set` of occupied addresses first.

```quiz
Q: Three cells in a straight line start with twelve sides. How many segments survive after you remove the interior edges?
- [x] Eight
- [ ] Ten
- [ ] Six
> There are two shared borders. Each removes one side from each of its two cells.
```

## The grid has corners too

A cell at column 3, row 5 spans from grid corner (3, 5) to corner (4, 6). Its right edge runs from (4, 5) to (4, 6). Multiplying **all four** numbers by the cell size turns a segment into pixels.

Draw every exposed edge as a separate subpath inside one stroke. `moveTo` lifts the pen to the start, `lineTo` sets a destination. A round line cap can hide tiny cracks between neighbouring segments. Keep the edge data in grid units and the same design survives a Zone that shrinks the cell size.

## Two ways to recognise garbage

The colour of an incoming row is part of our **rules**. The Dig counter uses that value to decide if a removed row was garbage. Recolouring the saved board could silently change your score.

Instead use a second pass. Mark just the occupied garbage cells. Try a round rivet or a pair of diagonal slashes. A difference in shape still works when the colours look almost identical. Ask somebody who has never played to point to the first hole.
