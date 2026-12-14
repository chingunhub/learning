---
title: "Where did the second go?"
minutes: 10
---

You saw the gap. You turned the T, dropped it and got one ordinary line. At full speed it looked like a spin.

Suppose you could grab the game by the progress bar, pull it back one frame and **play the ending again**. By the end of this course you'll use that trick to fix the move, turn the position into a shareable challenge and race your best solution.

## Start at the same place

If you've just finished [the CPU duel](/learn/m12/l9-play-the-cpu), you've already replayed a series of moves. Here even the time between moves matters.

You can start here directly. The lab gives you the rules in `engine/` and the bot's movement helpers in `cpu/`. You'll build one project in `src/`. The screen around it is supplied, so a button you bring to life in the first drill is still there in the last one.

A recording, or **tape**, needs a beginning. In free play the seed lets the rules deal the same pieces again. Later a puzzle will supply a particular stack, queue and goal. Keep a copy of that starting data. If you draw a new well tomorrow, yesterday's run should stay playable.

## What a pause costs

Try Left and Drop as quickly as you can. Now wait ten frames between them. Write down what changed in the list below the strip. Finish with another wait.

```viz replay-start-the-tape
{}
```

We picked a unit of time we control. One simulation frame lasts 20 milliseconds. That buys 50 steps each second. A phone can draw fewer pictures than a desktop and still reproduce the same run. Both process the same numbered steps.

Frame 0 is the untouched game. A key pressed during the first step is stamped 1. Our recorder accepts at most one command each step. A quiet step receives `null`.

## A short list and a long clock

A thousand quiet frames would fill a long array with identical entries. Instead, keep only the commands with their frame numbers. A separate counter remembers the length of the tape.

```js trace
const marks = [];
let elapsed = 0;
for (const key of ['L', null, null, 'X', null]) {
  elapsed += 1;
  if (key !== null) marks.push([elapsed, key]);
}
console.log(elapsed, marks);
```

Find the instant when `marks` stops changing but `elapsed` keeps growing. Try moving the increment inside the condition. Imagine replaying the result on a board where gravity is about to act.

```quiz
Q: Two tapes have the same commands at frames 1 and 12. Only the second tape runs until frame 30. Which field can tell them apart?
- [ ] The number of commands
- [x] The total frame count
- [ ] The seed
> The last key says when input stopped. The counter also includes the quiet ending.
```

## Who owns the start?

A spread like `{ ...start }` gives you a new outer object. Follow `puzzle.rows` through it and you'll arrive at the old array. A change through either object reaches both. For the plain data in this lab, `structuredClone` takes an independent copy all the way down.

In the drill the recorder has no playback yet. Read its output like a musician reading beats. Put Left on 1 and Drop on 12. You should be able to point to every tick between them without storing a single extra event.
