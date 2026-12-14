---
title: "Leave someone on the switch"
minutes: 10
---

Now play both halves of Borrowed Time yourself. Walk left from spawn until the runner stands on a. **Seal echo** records that walk and returns the room to beat zero. On the next run the echo walks left while you can head right. Once its recording ends, it keeps the plate down.

A session needs two pieces of history. `tapes` holds the sealed runs, oldest first. `track` holds what the live runner has pressed since the last rewind. Keeping the two separate makes it easy to draw, replay, and eventually undo them.

Try it here. Make an echo that stops one step short of the plate. Reset and give it one more left input. How many right inputs does it take to reach the exit? The blue stripe marks the plate under a runner.

```viz seal
{}
```

## What survives the rewind?

| Before sealing | After sealing |
| --- | --- |
| `tapes: []` | `tapes: ['LLL']` |
| `track: 'LLL'` | `track: ''` |
| One actor on the plate, tick 3 | Two actors at spawn, tick 0 |
| Crates wherever you pushed them | Crates at their blueprint addresses |

Every room sets a beat budget **per track** and a maximum number of sealed tapes. Reaching the beat budget closes the current recording to more movement. It can still be sealed if a slot is free. That gives a player who spent the last beat reaching a plate a way forward.

### Find the leak across time

It looks as though this code has built a new session. Has it? Before running it, predict both lengths. Watch the array numbers inside the session objects.

```js trace
const first = { tapes: ['LL'], track: 'R.' };
const next = { ...first, track: '' };
next.tapes.push(first.track);
console.log(first.tapes.length, next.tapes.length);
```

Spreading an object copies the values of its own properties. One value is a reference to the array of tapes. Try adding `tapes: first.tapes.slice()` after the spread. Now check the old list again. Keeping old sessions intact will make the next lesson on undo much easier to reason about.

```quiz
Q: One echo slot remains. Your unsolved runner uses its last beat bumping a wall. Which action can still change the session?
- [ ] Record a wait because the runner would stay still
- [ ] Press Left because the bump did not move the runner
- [x] Seal the full recording and start the next loop
> The bump consumed its place on the tape. Sealing checks the echo slot and can accept a full recording.
```

Try sealing an empty run in the drill, then try it after one step. Watch the two counters. Only one of those actions should produce an echo.
