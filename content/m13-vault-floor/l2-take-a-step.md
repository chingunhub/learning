---
title: "Where can a step end?"
minutes: 7
---

Cell 3 is at the right edge of a four-column board. Adding one gives 4, a perfectly good array index. But cell 4 is at the far left of the following row. A player pressing right should bump into the edge. The flat representation that made equality easy now asks you to remember the shape of the room.

## Take the step in two dimensions

Recover `x` with `cell % width` and `y` with `Math.floor(cell / width)`. Change one coordinate according to the input. Only after both coordinates are inside the rectangle should you flatten the destination again. This rule also works on sketches without an outer wall.

| Input | Change in x | Change in y |
| --- | ---: | ---: |
| U | 0 | −1 |
| R | 1 | 0 |
| D | 0 | 1 |
| L | −1 | 0 |
| . | 0 | 0 |

Choose a starting square on the left. The outline shows the raw sum when it still fits in the array. The board on the right shows the legal step.

```viz boundary
{}
```

### Catch an invisible jump

A legal right step has a useful property. It must start and finish on the same row. Here is a deliberately naive way to move, plus a check that catches its mistake. Which cell makes the last column in the log say `false`?

```js trace
const width = 4;
for (const cell of [2, 3, 4]) {
  const next = cell + 1;
  const fromRow = Math.floor(cell / width);
  const toRow = Math.floor(next / width);
  console.log(cell, next, fromRow === toRow);
}
```

The word for a property that should always hold is **invariant**. Try taking one step left instead. You'll find a second edge case without drawing anything. The rule is a good way to test your movement function even if you later choose a different way to store the map.

## Doors check entry

The supplied preview has a power button for channel `a`. Walk right towards A. Turn the power on, step into the doorway, then turn the power off. You can still leave the doorway. This detail will matter when the echo holding a plate walks away.

Movement asks a small question. Given the original cell, one button, and the currently powered channels, where would the actor finish? Returning its old cell for a refused step makes a bump easy to draw and easy to record later.

```quiz
Q: At width 5, cell 10 receives L. What should the movement function return?
- [ ] 9, the preceding index
- [x] 10, because its x coordinate is already zero
- [ ] 5, the cell one row above
> Cell 10 starts row 2. The proposed x would be −1.
```

The arrow buttons and keyboard follow the same function. Try the wall, the door and the exit in Borrowed Time. Then choose **Change room** for an open rectangle. Press Left at spawn and try Down twice. Which moves spent their input at an edge?
