---
title: "Which move earned the spin?"
minutes: 11
---

There is a tiny roof over the left side of the pocket. Turn the T clockwise, slide it to the floor and take your hand off the keyboard.

Would you lock it now?

## Put the two endings side by side

Choose **Drop now**. Then go back to the slide, make one more clockwise turn and drop. Follow the arm of the T that slides under the roof. Count how many cells remain in the well each time.

```viz replay-judge-the-finish
{}
```

Both paths begin with `CS`. C turns clockwise. S slides all the way down **without locking**. The ordinary `CSX` finish clears one line. The extra turn in `CSCX` changes the final pose, earns a full T-spin and clears two.

On this board the final hard drop travels zero rows. Blockfall preserves the successful turn when no movement occurs. A real translation after the turn would change what the spin detector remembers. You built that distinction into the [scoring rules](/learn/m06/l14-spins).

## Read the engine's receipt

A picture of a T near the floor is a poor referee. The engine already checks the corners, turn history and kick. It gives you a landing event with fields such as `type`, `rows`, `perfect` and `spin`.

For this workshop a spin goal needs a T, a **full** spin and a positive number of cleared rows. A perfect goal needs at least one row and a genuinely empty well after the clear. One block is still left after our T-spin double. That beautiful finish would lose a perfect-clear challenge.

```js trace
const locks = [
  { rows: 0, spin: 'full', type: 'T' },
  { rows: 1, spin: 'mini', type: 'T' },
  { rows: 2, spin: 'full', type: 'T' },
];
for (const note of locks) {
  const clears = note.rows > 0;
  const full = note.spin === 'full';
  console.log(clears, full, clears && full);
}
```

```quiz
Q: You earn a full spin with the final T. It clears nothing. Did you complete this workshop's spin challenge?
- [ ] Yes, any full spin counts
- [x] No, the spin must also clear a line
- [ ] Only if the tape stops immediately
> The goal names a full T-spin clear. The landing event must report a positive row count.
```

## Find the actual finish

The workshop says to use every printed piece. Suppose the queue is OO. You place the first O on frame 11 and the second on 35. The recording ends at 50 because you took a moment to celebrate.

Look for the first frame where the number of locks reaches two. Test **that** landing. A win ends at 35. A failure ends the attempt. Holding onto the last event for fifteen more frames should never move the finish line.

Test the two endings in your own workshop. In Replay, erase the turn just before the drop. Now you have a controlled experiment you can send to a friend.

```checkpoint
Q: A brush sets a cell three times. Which operation gives the same answer after any number of repeat visits?
L: m41/l7-paint-the-well
- [ ] Toggle its contents
- [x] Assign the selected ink
- [ ] Shift the row right
> Assignment is idempotent for a fixed ink.
---
Q: Two valid base-36 digits decode to 1,100. What should the decoder do?
L: m41/l8-share-a-board
- [ ] Cut off the first bit
- [ ] Wrap to the next row
- [x] Reject the code
> Ten binary digits hold values from zero to 1,023.
---
Q: A winning final lock occurs at frame 30. The recording keeps going for ten steps. Which time belongs on the leaderboard?
L: m41/l9-judge-the-finish
- [x] Frame 30
- [ ] Frame 40
- [ ] The first nonempty input
> The referee can stop as soon as the last required piece has landed.
```
