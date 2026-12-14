---
title: "A hard drop should feel heavy"
minutes: 11
---

Drop a piece eighteen rows. Now rest one on the stack and press Space. Both actions lock a piece. Should they have the same weight?

A little downward travel followed by a smaller rebound sells the first landing. Giving the second one a huge kick would feel strange. We'll use a few pixels of movement, easy to see in slow motion.

## Separate the distance from the clock

Distance sets the strength. Time sets which part of the bounce you're looking at. Measure the distance **before** calling `hardDrop`. Afterwards the active piece might already be at the top.

Start with two pixels even for a zero-distance lock. Give the effect at most six more, spread across the first sixteen rows. A twenty-row drop has the same strength as a sixteen-row drop.

```js trace
for (const distance of [-1, 0, 8, 16, 22]) {
  const fraction = Math.min(1, Math.max(0, distance / 16));
  console.log(distance, fraction);
}
```

Why bother testing −1 when a drop distance should never be negative? It makes the lower bound visible. A broken caller can be easier to diagnose when the camera stays on the board.

This is called clamping. Outside the useful range the output stays at the nearest end.

## Let the sign change

Imagine pulling a ruler down slightly and letting go. It swings past the centre and comes back. A sine wave gives you both directions from one clock.

| Age in ms | Angle | Sine | Direction on canvas |
| ---: | ---: | ---: | --- |
| 0 | 0 | 0 | centre |
| 50 | π/2 | 1 | down |
| 100 | π | 0 | centre |
| 150 | 3π/2 | −1 | up |
| 200 | 2π | 0 | centre |

JavaScript's `Math.sin` wants radians. At 100 ms the angle should be `Math.PI`, so at any age the angle is `age * Math.PI / 100`.

A pure wave would keep going. Multiply it by `Math.exp(-age / 95)`. This shrinking number is the **envelope**. At 50 ms it leaves about 59% of the strength. At 150 ms it leaves about 21%. The rebound is smaller even though the sine has reached the same size again.

Drag the clock through zero, then change the distance. The sketch doubles the movement so you can see it against the dashed floor. The graph and the readout show the actual displacement.

```viz impact
{}
```

```quiz
Q: You add the previous frame's displacement to the new value. Why does the same replay travel farther on a fast monitor?
- [ ] Math.sin changes with the refresh rate
- [x] You have added together more samples of a position that was already absolute
- [ ] The drop was taller
> The curve gives the displacement from rest at the requested age. Sample it once and draw at that position.
```

## Move the picture together

The stage saves the canvas transform, moves the whole well by your return value, draws the stack, ghost and active piece, and restores the transform. The score is still. A shake that moves only the stack makes the ghost look wrong.

Try a drop. Pause the picture and scrub back and forth through the first 200 ms. Turn **Still** on. You should still see the clear and be able to play. The well itself should stay put.

```checkpoint
Q: A flying block uses the colour of a piece that has just fallen into the gap. What got read too late?
L: m17/l1-keep-the-colours
- [x] The colour in the full row
- [ ] The next bag
- [ ] The score
> Save the record while the full row is still in the grid.
---
Q: During entry a hold and a turn were buffered. How many times should the picture replay them?
L: m17/l2-let-go
- [ ] Once per frame
- [ ] Once at the end
- [x] Never
> The rules consume the buffer. Replaying the picture should have no side effects.
---
Q: Every cell of a proposed rescue is above the visible well. The collision check passes. Do we accept it?
L: m17/l3-one-row
- [ ] Yes
- [x] No
> This studio also requires at least one visible cell.
```
