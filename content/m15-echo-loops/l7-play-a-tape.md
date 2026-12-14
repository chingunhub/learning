---
title: "Record the button you pressed"
minutes: 9
---

Imagine recording the runner's screen position on every beat. When another runner pushes a crate into that path on the next loop, the recording would walk straight through it. An Echo Vault tape saves the **input** on each beat. The engine decides where that input takes the echo on the current board.

A tape is just a string. `'LL.'` means Left, Left, Wait. Put the oldest sealed tape first. The live runner supplies the last command.

| Beat index | Old tape `'LL'` | Newer tape `'.R.'` | Live track `'DDRR'` |
| --- | --- | --- | --- |
| 0 | L | . | D |
| 1 | L | R | D |
| 2 | . | . | R |
| 3 | . | . | R |

An echo whose tape runs out waits on its last cell. That single rule lets an echo hold a plate while you cross the room. An explicit wait inside a tape spends a beat just like an exhausted echo's wait, but the explicit wait is part of the authored recording.

## An absent command can still spend time

`??` uses the value on its right only when the value on its left is `null` or `undefined`. That's handy when a string runs out of characters. Which two beats will make the actor wait?

```js trace
const tape = 'L.';
for (const beat of [0, 1, 2]) {
  const raw = tape[beat];
  const button = raw ?? '.';
  console.log(beat, raw, button);
}
```

A dot at beat 1 was recorded. The wait at beat 2 is supplied by playback. They move the runner in exactly the same way. Later, a scoreboard will care how many beats someone actually spent recording the tape.

## Play to the cursor

`replay(room, tapes, track)` begins at beat zero every time. The **live** track determines how many beats to simulate. A three-beat preview can inspect the start of a ten-beat echo. If the live runner wins after two beats, return that winning world.

The live runner keeps asking to go right. Compare **LL** against **LLL**. Then add one extra **R** to the echo. Can the door close while the runner stands in it?

```viz tape
{}
```

```quiz
Q: The echo tape still contains four letters after the live track ends. Where should the replay stop?
- [ ] After all four extra letters to show the full echo
- [x] At the end of the live track, or earlier if the runner won
- [ ] When the echo is next on a pressure plate
> The live track is the clock for this run. A long echo does not add turns to it.
```

In **Borrowed Time**, step through the preview until the echo reaches a. Look at the extra Right inputs that seem to lead nowhere. Why did the runner record those too?
