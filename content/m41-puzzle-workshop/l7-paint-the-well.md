---
title: "Paint eight rows without losing Undo"
minutes: 10
---

You have a perfect place to practice a T-spin, buried under twelve pieces of setup. How much of that work could you spare the next player?

Give them the bottom of the well, the remaining pieces and a goal. Start with a brush.

## Locate the cell twice

The editor shows eight rows, each ten columns wide. In the editor, the top left is `[0, 0]` and the bottom right is `[7, 9]`. In a twenty-row game the same bottom right cell is `[19, 9]`. We add the twelve empty rows above the editor only when making the playable world.

Each editor row is a string. A dot is empty. A hash is an occupied square. One unfamiliar detail can save you a lot of pain here. A JavaScript string is immutable. To change a cell, make a new row that leaves room for your ink between two slices.

```js trace
const previous = '...#......';
const column = 4;
const left = previous.slice(0, column);
const right = previous.slice(column + 1);
console.log(left, right);
console.log(left + '#' + right, previous);
```

Try column zero. Then try nine. Both replacements should still produce exactly ten characters.

## Remember the stroke

Dragging across five cells can deliver more than five pointer events. A hand trembles. A pointer can visit the same square twice. A brush that toggles the cell each time will leave holes along the way.

Repeatedly applying the same ink should give you the same result. This property is called **idempotence**. Try the switch below. Pass over the centre cell twice and check which version you would ship.

```viz replay-paint-the-well
{}
```

Group a drag into one stroke. Save the previous array once. Make a shallow copy of the list, then replace each affected string on the copy. The strings themselves are safe to share.

On the second visit to a row, read the latest string in your new array. Starting from the old board on every visit quietly erases the earlier cells of that same stroke.

```quiz
Q: A stroke visits two different columns in row 7. Only the second survives. Where should you read the row before applying the second edit?
- [ ] The untouched input board
- [x] The current row in the new array
- [ ] The row above it
> The current copy includes the first visit. Returning to the original string loses that work.
```

## Build a well quickly

Think of an incoming garbage line. Choose a gap and make a row with nine filled cells. To keep the height fixed, the top row has to leave. Check it before doing any work. If it contains a block, the safe result is `null`. The editor can explain why the move failed and leave Undo alone.

You can also pause a replay and choose **Train here**. This copies the settled stack and the pieces still to play, then resets the active piece to its spawn. You can change the goal and queue before practising. A stack above the editor's top edge needs an earlier frame.

In the workshop set the gap to 4, counting from zero. Add four rows. Can a vertical I reach the bottom? Put a single square over the opening and save that version too. You're going to give both stacks to a solver.
