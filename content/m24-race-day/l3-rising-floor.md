---
title: "Put a hole in a row"
minutes: 12
---

A good opening can keep the floor neat for quite a while. Let's put something underneath it that the player didn't build.

A garbage row is almost full. You still have to fill the gap to get rid of it. Counter used the colour `GARBAGE` to recognise these rows in the bot arena. This time we'll make them.

## Which row moves first?

When a new row comes in from below, every existing row moves up. The array already knows how to do both halves of the job. Try it on a small well. Before adding the second row, look at the top.

```viz floor
{}
```

`shift()` returns the row it removes from the front. Save that row and inspect it. If it contains even one real block we've pushed something out of play.

**Overflow is sticky.** Once a row has been lost, a later empty row mustn't make us forget it. This is a different problem from a blocked spawn. A new piece might still fit one row higher. We can't recover a block that already went over the edge.

## Roll once

For this training mode we'd like neighbouring rows to have different gaps. You could keep rolling until the new column differs. You don't know how many rolls that will take. With a test generator that always returns zero, you might wait forever.

Instead, imagine nine tickets numbered 0 through 8. Lay them on the ten columns, skipping the previous gap.

```js trace
// Previously the gap was at column 3.
const tickets = [0, 1, 2, 4, 5, 6, 7, 8, 9];
const roll = 0.36;
const index = Math.floor(roll * tickets.length);
console.log(index, tickets[index]);
```

Set the roll just below 1. Which column disappears if you accidentally multiply by 8?

The first three tickets match their column. Every later ticket is one behind. You can do that calculation without allocating the array.

```quiz
Q: The last gap was in column 0. A roll picks ticket 0. Which column is empty?
- [ ] 0
- [x] 1
- [ ] 9
> Skip the previous column by adding one to every ticket at or above it.
```

## Keep the two kinds of luck apart

The preview creates a second random generator for garbage. Hammer **Add 3 rows** or leave it alone and the same seed still gives the same sequence of pieces. That separation matters even more when we put two players side by side.
