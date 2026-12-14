---
title: "Why leave four columns empty?"
minutes: 12
---

Master sees a clear. Perfect sees a chance to empty the board. 4-Wide sees an unfinished building.

This bot wants a long sequence of **consecutive** clears. Clearing two rows with one piece might be worse for that goal than clearing one row with each of two pieces. The thing it's saving up is a supply of future turns.

## A little arithmetic in the right-hand lane

Set aside the left six columns for a wall. Keep the other four almost empty. Give those four columns three blocks to begin with. The [four-wide strategy guide at FOUR](https://four.lol/stacking/4-wide/) calls these the residual blocks. We'll store their count in `residue`.

Drop four more blocks into the lane and clear one row. The clear takes six blocks out of the wall and four out of the lane.

**Three plus four minus four is three again.**

```viz residue
{}
```

It's a loop you can repeat, provided the next shape fits. The three surviving cells can sit in many different arrangements. Some are much easier to follow than others.

```quiz
Q: You begin with three blocks in the lane. The last piece puts three of its four cells in the lane and the other in the wall. One row disappears. How many lane cells remain?
- [ ] Three
- [x] Two
- [ ] Zero
> This placement gave the lane only three new cells. The row still took four away.
```

### Count four turns in one lane

Assume that every new piece goes entirely into the lane. On the third turn no row clears. Will one ordinary single put the lane back where it started?

```js trace
let residue = 3;
for (const removed of [4, 4, 0, 4]) {
  residue += 4;
  residue -= removed;
  console.log(residue);
}
```

The extra four cells survive another normal turn. Shapes matter here, but a simple count already tells you to look for a different way out of trouble.

## Count what you can use

A wall can be twelve rows tall and have a hole in its bottom row. That looks impressive until you try to put the first clear through it. A move aimed at the empty lane can't fix a missing cell in the wall.

Count from the **bottom**. If all six wall cells in a row are present, go up one. Stop the first time you find a gap. Call the answer `ready`. Keep `peak` as a separate signal for danger.

## Which bumps are on purpose?

Measuring ordinary bumpiness across the whole well would punish the drop from the wall to the lane. That's the very shape we want. Only compare neighbouring heights **inside the wall**. A new goal can change the meaning of a familiar measurement.

In this drill, teach the bot what it wants during construction. In the next one you'll decide when to stop building.
