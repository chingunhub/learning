---
title: "When does a game finish?"
minutes: 12
---

Start with a peculiar question. The well is empty, a new bag has arrived and the game is **over**. How can all three be true?

In Sprint you just cleared your fortieth line. A perfectly good block game can finish without a blocked spawn.

## Same moves, different purpose

We'll use the engine from Build Blockfall, the instant clears from Game feel studio and later the seven rivals from the bot arena. This is a new workspace. You can start here even if you took a break between courses. The earlier source files are available to read.

Let's give one short sequence to three games. Every lock happens at the same time and clears the same number of rows. Only the rules change. Predict which race finishes first.

```viz races
{}
```

- **Sprint** asks how quickly you can clear 40 lines. The clock measures your result.
- **Blitz** gives you two minutes. The clock decides when you have to stop. Your score measures the result.
- **Marathon** sets a much longer finish at 150 lines. The old level and gravity code makes the later rows harder.
- **Free play** keeps going until you run out of room.

These are Blockfall's rules. A mode doesn't need its own copy of the movement, scoring or drawing code.

## A rule can be data

We could sprinkle `if (mode === 'sprint')` through the game. Or we could pass a small object to a function that knows nothing about mode names.

```js
const shortRace = { lines: 12 };
const run = { lines: 10, score: 900, ms: 48000, over: false };
const result = finish(shortRace, run);
```

The **rule** says what counts. The **run** is a reading from the game. `finish` returns a decision. Now you can test a 12-line race by changing a number.

What will the scoreboard say on the final turn of this tiny race?

```js trace
const rule = { lines: 12 };
const run = { lines: 10 };
for (const cleared of [1, 2, 1]) {
  run.lines += cleared;
  const reached = run.lines >= rule.lines;
  console.log(run.lines, reached);
  if (reached) break;
}
```

Replace `>=` with `===` and run it again. Which extra turn did you let the player take?

## Draw the boundary carefully

You're at 39 lines. A double takes you to 41. Testing `run.lines === rule.lines` would miss the finish. And a progress bar at 102.5% would draw beyond the frame.

If the winning lock also blocks the next spawn, the finish wins. The player earned the last lines. Blitz has a different edge. Check the time *before* accepting a new command. At 120,000 ms the window has shut.

```quiz
Q: A piece locks on a 150-line target, clears the last row and blocks the next spawn. Which result should our finish check return?
- [x] The line goal was reached
- [ ] Top out, because the game is marked over
- [ ] Wait for the player to place one more piece
> The old engine reports the blocked spawn faithfully. The race decides what that means.
```

In **Play**, use **Near finish** to go straight to the decision. A tiny test like that will save us a surprising number of long games.
