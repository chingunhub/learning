---
title: "Leave a way in for the T"
minutes: 14
---

What would have to be true **before** a T could spin into the stack?

For a triple, we'll need three almost complete rows, space to turn and a little roof to kick under. A board can have a beautiful T-shaped hole and no way in. A T with a perfect entry can still leave half a row behind.

## Save four empty cells

Number the rows **from the bottom** again. At a possible base, read the low row, the middle and the high row. The next two are the ledge and roof. Missing rows count as zero.

A triple takes the three cells above one another in column `x` plus one neighbour in the middle. Call that neighbour the wing. It can be on either side. A double needs one low cell and three across the middle.

```viz spinPockets
{}
```

Try one change at a time. Put a block in the middle of the shaft. Undo it. Take away the little roof. Which change makes the shape impossible *as it stands*, and which one just means we still have work to do?

### Reserve two squares

Use one row of a possible triple. If a block occupies one of the required cells in the middle, that particular entrance has gone. Try a block on the other side of the shaft.

```js trace
const x = 4;
const shaft = 1 << x;
const wing = 1 << (x - 1);
const open = shaft | wing;
for (const row of [0, wing, 1 << 7]) {
  console.log(row, row & open);
}
```

A zero overlap can only make this **candidate** worth checking. It says nothing about how the piece will travel here. The next drill makes that distinction playable.

## Score space we can still fill

Three rows have thirty cells. Leave four for the T. Subtract the blocks we already have. That's how much more we need.

If we have three setup moves left, twelve missing cells is feasible by area. Thirteen is hopeless on this branch, even before we try a placement. This bound only holds because our setup moves don't clear rows.

A corner cell under the wing makes the shape more attractive. For a triple we also want the cell above that wing. Extra reward for a roof gives the search an incentive to build something it would normally avoid.

```quiz
Q: A triple has three clear shaft cells, a clear wing, all twenty-six other cells and a roof. What can the scanner promise?
- [ ] The next piece can definitely spin
- [x] The target is worth a real movement check
- [ ] A T is definitely next
> The scanner never tried an input. It knows neither the order of the next pieces nor all the cells above the roof.
```

## A shortcut with a price

Reject new holes outside the pocket. The expression `~low & mid & ~shaft` marks empty low cells, covered by a block in the middle, except in the shaft. JavaScript also flips the high bits of `~low`. The AND with an actual row limits the result to our ten columns.

We'll only inspect six possible bases near the surface. A deeper setup could exist. We are choosing a cheap clue to steer a search, and the search must still prove the final move.
