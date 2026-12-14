---
title: "A playhead you can pull backwards"
minutes: 12
---

Play until frame 120, jump back to 18 and step forward again. What should happen to a line that disappeared on frame 93?

Trying to undo a clear would mean recovering every colour you removed. Undoing a hold can reach into the next bag. Let's ask the engine a much easier question.

## How far do we have to walk?

For a forward jump from frame 3 to frame 7, drive frames 4, 5, 6 and 7 in order. A jump backwards can start again from the original seed. Every move you need is still on the tape.

Use the playhead to arrive at 7. Now visit 3, then 7 again. Look at the two counters. The amount of work can change even when the destination is identical.

```viz replay-playhead
{}
```

This is **deterministic replay**. With the same starting data, rule version and sequence of steps, the engine produces the same states. Reading today's time or calling an unseeded random generator from the rules would break the promise.

## Two counters with different jobs

`frame` is the last completed step. `index` points to the next unconsumed event. The next event might be a long way ahead.

```js trace
const events = [{ frame: 2, key: 'L' }, { frame: 5, key: 'X' }];
let index = 0;
for (let frame = 1; frame <= 6; frame++) {
  const event = events[index];
  const due = event?.frame === frame;
  console.log(frame, due ? event.key : 'wait');
  if (due) index++;
}
```

Stop on frame 3. The drop is already visible to the reader. Why should it stay at the front of the unread list? Step past frame 5 and watch the optional chain handle the end of the array.

```quiz
Q: You rewind the world and reset the frame number but leave the event index at the end. What happens?
- [ ] Earlier commands play twice
- [x] Time advances with the earlier commands missing
- [ ] The tape is erased
> The reader needs the next unread event for its new starting frame. Reset the event index too.
```

## Let a function remember

`player(tape)` will make a world and return a function called `seek`. That function can still see the variables created by the outer call. JavaScript calls this a **closure**. Two calls to `player` give you independent readers, even when both are watching the same tape.

Before the loop, round the requested frame down and clamp it into the available recording. If it's behind you, build a fresh world **and reset both counters**. At the same frame there's nothing to do.

The value you get back is a working world. If you want to compare point totals at 18 and 120, read the number at 18 before moving on. Keeping two references to one changing object can give you two copies of the later score.

## Slow down the viewer

Try **Stack study** at quarter speed in the drill. The viewer gives you four times as long to look at a step. Each call to the rules still advances exactly 20 ms. Find a gold drop mark, step back once, and predict what the next piece will be. In the next chapter you'll take the controls at that exact spot.

```checkpoint
Q: A key arrives after three quiet steps. Which frame holds it?
L: m39/l1-start-the-tape
- [ ] 0
- [ ] 3
- [x] 4
> Frame zero is the start. The key belongs to the fourth completed step.
---
Q: At the start of a training puzzle, what does one quiet frame advance?
L: m39/l2-one-frame
- [x] The recording clock
- [ ] The active piece
- [ ] The printed queue
> Puzzle gravity is off. The attempt still takes time.
---
Q: You are at frame 8 and ask for frame 8 again. How much simulation work is needed?
L: m39/l3-playhead
- [ ] Eight new calls
- [x] None
- [ ] One extra step
> The reader already holds the world at the requested frame.
```
