---
title: "Throw the actual blocks"
minutes: 12
---

The last S twisted into a tiny pocket. You could put the word SPIN across the well. Or you could lift the four green blocks out of the hole, let them turn as they separate, and watch the next piece go straight on falling.

If the landing emptied the well, the last four blocks tell only part of the story. Use **every cell that vanished**. You saved those cells for a reason.

## Choose one thing to say

A single note can describe a spin, a clear, a perfect clear and the end of a combo. Running a separate celebration for every true flag would bury the new piece. Choose a priority and return as soon as you have a match.

| First match | What breaks apart |
| --- | --- |
| Empty well after a clear | The entire saved picture |
| A spin | The shape that locked, including its own colour |
| A broken back-to-back chain | The badge beside the well |
| Four rows | Two edges of the cleared strip |

The picture of a spin lives in `note.shape`, `row` and `col`. These are exactly the fields `pieceCells` reads. You can pass it the note directly. Its result gives you the positions. Add the colour from the note.

```quiz
Q: A spin emptied the well. Why would concatenating the full picture with the piece cells be wrong here?
- [x] The cells that completed the rows would be celebrated twice
- [ ] A spin can never empty the well
- [ ] The snapshot has no positions
> The last piece is already in the snapshot. Choose the largest story once.
```

## Keep the launch, sample the flight

An initial position and an initial velocity can describe the whole path. The stage measures distance in **cells** and velocity in **cells per second**. It puts the origin at the centre of the source cell. The canvas points down. An upward launch has a negative vertical speed.

```js trace
// Starting at height 10, moving up at 8 cells per second.
// A downward acceleration of 20 adds half that times t squared.
const age = 500; // milliseconds
const t = age / 1000;
const y = 10 - 8 * t + 10 * t * t; // 8.5
console.log(y);
```

Change the age to 400 ms and then 300 ms. The two sides of a flight can pass through the same height. What additional fact would you need to know which way the block is moving?

At one second the answer is 12. The block has come down past its starting height. This is a little throw with constant acceleration. In the horizontal direction there's no acceleration, so it travels at its launch speed.

Rotation works the same way. Multiply radians per second by seconds in the air. By choosing opposite signs on adjacent blocks you get a little tumble instead of four identical windmills.

The dots are 100 ms apart. Give the shard a stronger upward kick. Watch the green velocity line change direction even while the fragment keeps turning.

```viz arc
{}
```

## One last clock

Launch the edges of a big clear a few milliseconds apart. That costs one more field on the launch record, `delay`. At age 50 ms, a fragment with `delay: 40` is only 10 ms old. A fragment with `delay: 60` hasn't left yet.

Write `sample` so it can answer at **any** age. Never erase the launch. Scrub a perfect clear backwards and the old row should fit together exactly.
