---
title: "Change what happened on beat three"
minutes: 9
---

You push a crate off a plate and notice the mistake two beats later. Moving every actor backwards would not tell you which runner pushed it, what the door read on that beat, or whether a failed input ever moved anybody. You do have the starting room and the exact input history. Replay a shorter prefix and those details fall out of the rules you already wrote.

Suppose `tapes = ['LLL']` and `track = 'RRR.R'`. Seeking to beat 3 draws the world produced by `'RRR'`. You can still seek forward to see the wait and the last Right. Committing a branch at beat 3 makes `'RRR'` your new live recording. If you now press Down, the suffix becomes `'D'`.

Watch the thin line between the commands. After **Inspect**, the pale commands still exist. After **Keep prefix**, they’re gone. Set the cut to beat zero, then choose a new input. How long is your track now?

```viz-pipeline
{title:'Edit a recording',track:'RRR.R',cursor:3}
```

Try that in a nine-cell corridor. The outline marks the echo and the solid disc is you. Slide to beat five, then back to beat three. Check that the last two commands are still there. Now choose **Keep prefix** and walk left. The echo has its own tape. Which commands did it lose?

```viz rewind
```

## A cursor sits between commands

Work on the tape before involving the whole game. The cursor counts how many commands have already run. On beat 2, should the second D survive?

```js trace
const track = 'RDDL';
const cursor = 2;
const prefix = track.slice(0, cursor);
const revised = prefix + 'RR';
console.log(track, prefix, revised);
```

`slice` excludes its end index. Try a cursor of 0 and then one equal to the string length. Those two cases should give a fresh start and a copy of the entire history. One more experiment is worth doing. Pass −1. JavaScript counts back from the end, so a history control that promises to stop at zero needs an explicit lower bound.

## What should Undo do at beat zero?

If the live track has inputs, Undo removes one. If it is empty, the move the player made most recently was **Seal echo**. Undo that seal by lifting the newest sealed tape back into the live slot and rebuilding the world reached at the **end** of that tape. Earlier echoes still participate. This is how a player corrects the tail of a nearly perfect walk without retyping it.

```quiz
Q: Two tapes are sealed, 'LL' then 'RD'. The live track is empty. What history should a single Undo produce?
- [x] One sealed 'LL', live 'RD', viewed at the end of beat 2
- [ ] Keep both tapes and return to an empty room
- [ ] One sealed 'LL', live 'R', viewed at beat 1
> Undoing the seal restores that entire recording as the live run. A second Undo would remove its D.
```

The preview starts with a nearly finished escape. Inspect an earlier beat, return to the end, then try **Keep prefix** and take a different step.

## Read the rewind

```checkpoint
Q: After two beats, an echo runs out of commands while it stands on b. What does it contribute on beat three?
L: m15/l7-play-a-tape
- [ ] It restarts its recording
- [ ] It disappears from the plate
- [x] A wait command from its current location
> A finished echo remains present at its last position.
---
Q: Your full, nonempty live track is unsolved and one echo slot is free. What happens when you seal it?
L: m15/l8-seal-a-loop
- [x] Another loop begins with the tape saved and the crates reset
- [ ] The live track continues for one extra turn
- [ ] The new echo starts at the last live cell
> The recording survives a rewind. Each loop begins in the blueprint world.
---
Q: You seek back two beats in the preview, inspect a box, and seek forward. What changed in the saved live tape?
L: m15/l9-branch-in-time
- [ ] The old suffix was replaced by waits
- [x] Nothing, because seeking only reconstructs a view
- [ ] The two commands were moved to an echo
> Only committing a branch shortens the live recording.
```
