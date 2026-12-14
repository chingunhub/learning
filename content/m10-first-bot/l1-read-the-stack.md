---
title: "Read the stack"
minutes: 8
---

Look at a falling square. You can probably point to a sensible place for it before it has fallen a single row. What did you see? Perhaps two columns had the same height. Perhaps another landing would cover a gap. A CPU player needs a way to put numbers on those observations.

You can start this course with arrays, loops, and functions. The finished Blockfall engine is supplied in the read-only `engine/` folder. You write the CPU in `src/`. Your files carry into the next drill. By the third drill you can watch it play. In the last one, you get the other well.

## Read one column from the top

The floor is just below the last row. A column's **height** is the distance from the floor to its highest occupied cell. Every empty cell below that first block is a **hole**. Follow column 1 in this little well. The height is three even though it contains only two blocks.

```viz-grid
{ title: 'A three-column slice of the well', labels: 'index', size: 32,
  rows: ['.#.', '#..', '##.'],
  steps: [
    { mark: [[0,1]], caption: 'The roof of column 1 sits at row 0. Its height is 3 − 0 = 3.' },
    { mark: [[1,1]], caption: 'This empty square lies below the roof. Count one hole.' },
    { mark: [[0,2],[1,2],[2,2]], caption: 'Column 2 is open to the sky. Its height is zero and it contributes no holes.' }
  ] }
```

### Count what the drawing hides

Turn one column into an ordinary array so we can follow a single loop. The top cell comes first. Predict the first occupied index and the number of blocks. Step through the code and follow `first`.

```js trace
const column = [null, 'J', null, 'S'];
let occupied = 0;
let first = -1;
for (let row = 0; row < column.length; row++) {
  if (column[row] === null) continue;
  occupied++;
  if (first === -1) first = row;
}
console.log(first, occupied);
```

The first block sits at index 1. The column reaches three rows above the floor, but there are only two blocks. Can you work out the number of holes from those two measurements?

The initial `-1` has a job. It tells us we haven't met a block yet. Try `[null, null]` and then `['J', null]`. If we used `0` as the signal, we couldn't tell those two situations apart. And if the column stays empty, don't subtract that signal from the length. Decide what height an empty column should have first.

## Read the surface sideways

The heights above are `[2, 3, 0]`. Add them for a total height of `5`. Now walk along the roof. The first step changes by one, the second by three. Add the absolute changes and the **bumpiness** is `4`. The two outside walls never enter that sum.

These measurements can disagree. Covering a deep gap with a flat piece can make the roof smoother while leaving several holes. Later you will decide how much each signal matters.

```quiz
Q: A four-cell column reads empty, block, empty, empty from the top. What does it contribute?
- [ ] Height 1 and two holes
- [x] Height 3 and two holes
- [ ] Height 3 and three holes
> The roof is at row 1. The two empty cells below it count. The empty cell above it is open sky.
```

### Separate the signals

Try to change the hole count while keeping every height the same. Then cover the top row and look at the costs. Would you trust a score that used bumpiness alone?

```viz profile
{}
```

In the drill, choose a square high in an empty column of the left well. Predict how many orange holes a new roof would create. Click the square, or focus the board and use the arrows and Enter to place the block.
