---
title: "Race the version of you from yesterday"
minutes: 12
---

Yesterday you solved the pocket in 2.28 seconds. Today you see the route immediately. You're faster to the floor, but you hesitate before that last turn.

Where is yesterday's T right now?

## Pick the right opponent

A saved time needs a board, a queue and a goal. You already have a compact description of all three in the share code. If any one changes, the old run belongs in another race. Two different seeds are fine here because a puzzle supplies every piece.

Replay each candidate with `judge`. A failed run has no finish time. A successful recording might have a long quiet tail. Keep the earlier **winning frame**, and retain the old recording in a tie. Returning a copy lets the player edit a run later without moving the goalposts.

## Give both readers one clock

The first live input starts the clock. For each frame, the lab records what you did and asks the ghost reader where it was at the same time. Each side has its own world. The only thing the two share is a number.

Set your finish one frame ahead of yesterday, then one behind. Drag the clock across the finish. Now rewind. What information should vanish when you go back?

```viz replay-race-your-best
{}
```

You know the ghost's whole future. The racer is only entitled to the result through the current frame. A useful trick is to replace every finish you can't see yet with `Infinity` for that comparison.

```js trace
const you = 8;
const ghost = 6;
for (const frame of [4, 6, 8, 5]) {
  const a = you <= frame ? you : Infinity;
  const b = ghost <= frame ? ghost : Infinity;
  console.log(frame, a, b, Math.min(a, b));
}
```

If both times are still infinite, nobody has won. Equal **finite** times are a tie. Once a winning frame is in the past, a later finish cannot change it.

```quiz
Q: The other player finishes on frame 90 and you finish on frame 93. What should a rewind to frame 89 report?
- [ ] A ghost win
- [x] No winner yet
- [ ] A tie
> Both finish times lie in the future at that point in the replay.
```

## Build a practice routine

Choose **Race** and start with T pocket. Beat the demo or finish behind it. Either way your first successful live attempt gives you a ghost. Choose **Race best** and try to arrive a little earlier. Best recordings stay in this browser when local storage is available. Use **Tape file** to carry a win somewhere else.

Open your replay and select the final drop. Back up two commands. Which one could you skip? Try the edit, then compare both outcomes before practising the faster route.

You now have a way to settle a disagreement with a playable experiment. [Game feel studio](/course/4) will give the lock a different impact. Later, [two clients](/learn/m34/l18-first-disagreement) can use your comparison function to catch the first disagreement in a network match.

```checkpoint
Q: The search sees a resting piece with room to turn. What should it explore?
L: m42/l10-find-a-route
- [ ] Only the current hard drop
- [x] The current lock and the legal moves from rest
- [ ] Only moves that go up
> An optional lock can coexist with a legal final rotation.
---
Q: A child search exhausts its budget before visiting its next board. What does the parent know?
L: m42/l11-prove-the-puzzle
- [x] At least one branch is still unknown
- [ ] The puzzle is impossible
- [ ] The current path is a proof
> An incomplete search cannot prove that every route failed.
---
Q: Two tapes solve the same board with the same queue and goal. One finishes earlier but records longer. Which makes the better ghost?
L: m42/l12-race-your-best
- [ ] The smaller file
- [ ] The shorter recording
- [x] The earlier finish
> The clock stops at the winning lock. Extra silence does not cost the player time.
```
