---
title: "More than one landing is on screen"
minutes: 11
---

Make a perfect clear. Now drop the next piece while the fragments are still in the air. Did the first celebration vanish? So far the stage has had room for just one landing.

Let's fix that without going back to a pause.

## Keep a few live records

There are two useful numbers on every mark. One is the landing note, with all the evidence you captured. The other is the age of this particular copy on screen. Take a snapshot on paper.

| Mark | Age now | After another 100 ms |
| --- | ---: | ---: |
| A | 1530 | 1630, retired |
| B | 610 | 710 |
| C | 0 | 100 |

Now add D. How old should it be? The 100 ms have already passed, so its age is **zero**. Reverse those two operations and a new picture loses its first 100 ms. The bounce may have finished before it ever gets drawn.

```quiz
Q: You draw eighty fragments for every effect and never remove the old records. After a few minutes, what's taking longer?
- [x] Every frame still visits all of the expired records
- [ ] The game must wait for the next bag
- [ ] The square piece has more cells
> Fading to transparent doesn't remove an item from a list. Stop visiting it as soon as its work is done.
```

## Set a budget

Keep a small live list. Drop records at 1600 ms, when even the longest face has returned home. Put a second bound on the length of the list. If a very fast player makes five landings inside that window, keep the newest four.

The rules have already banked every point. Throwing away an old picture must never change what happened in the game.

### Let two clocks disagree

These numbers are ages in milliseconds. Advance every mark through one slow frame and decide which ones still deserve drawing time. A mark may survive this filter and already be too old to put words on the screen.

```js trace
const marks = [700, 120, 35, 0];
const dt = 950;
const aged = marks.map(age => age + dt);
const visible = aged.filter(age => age < 1600);
console.log(marks, visible);
```

Try 900 ms instead. An effect exactly at its lifetime can be removed without one last transparent frame. The original list should remain unchanged so you can always replay the comparison.

## A single place for words

If each effect paints its own title, three wins mean three titles on top of each other. Give the strip beside the board to **one** winner. A quiet piece locking into the floor shouldn't erase a perfect clear. Two spins of the same importance should leave the more recent one visible.

Walk through visible records from oldest to newest. Save the strongest caption seen so far. On a tie, replace it. That last detail is the difference between `>` and `>=`.

Leave the gap at 240 ms. Step the clock from 940 through 960 ms. Why do you see an L spin? Slow the landings down and find a time when pictures are still alive, but the title has gone quiet.

```viz mix
{}
```

## Judge the result in motion

Try four small experiments with the finished game.

1. **Perfect**. Drop twice. Make sure the first burst survives the second landing.
2. **High spawn**. Slide into space before locking. The audience should still be able to read the board.
3. **Break**. Compare a chain of 3 to a chain of 30. With sound on and eyes closed, which one had more to lose?
4. **Free play**. Play a minute with **Still** on. Can you still tell a difficult clear from a regular one?

In a real game the best test of an effect is often the next input. If a player misses the next move because you covered the gap, start by moving the effect.

```checkpoint
Q: Which stage of a sound should know about the speaker?
L: m19/l12-envelopes
- [ ] The function that rates a clear
- [ ] The function that chooses semitones
- [x] The function that schedules audio nodes
> Keeping a list of values in the middle gives you something you can rehearse and test.
---
Q: A landing can cause relief and bliss. How do all seven faces agree on one starting event?
L: m19/l13-faces
- [ ] Keep a different copy of the rules for each bot
- [x] Read the same note and choose a response in priority order
- [ ] Write the expression into the grid
> Reactions are an interpretation of one event.
---
Q: A second hard drop cuts off the first burst. What needs to grow?
L: m19/l14-compose
- [x] The short list of pictures still alive
- [ ] The time the player waits
- [ ] The lifetime of every old note
> Let the pictures overlap while the game moves on.
```
