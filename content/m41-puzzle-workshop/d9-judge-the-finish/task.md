---
title: "Drill: verify the last lock"
kind: forge
workspace: replay
env: node
summary: "Use the engine to judge a perfect clear or a T-spin. A short recording can make a stronger claim than a screenshot."
focus: ["src/judge.js"]
parts:
  - { title: "Check the landing note", file: src/judge.js, symbol: hit }
  - { title: "Find the finish frame", file: src/judge.js, symbol: judge }
readonly: ["preview.js"]
preview: preview.js
needs: ["m41/l9-judge-the-finish","m39/l3-playhead","m41/l8-share-a-board","m06/l14-spins"]
---

Use the engine to judge a perfect clear or a T-spin. A short recording can make a stronger claim than a screenshot. Work in `src/judge.js`.

### 1. Check the landing note

`hit(goal, note)` returns a boolean. A missing note or a landing without a cleared line never qualifies. For `'perfect'` require `note.perfect === true`. For `'spin'` require a T and `note.spin === 'full'`. Reject any other goal. The engine has already checked how the piece got there.

### 2. Find the finish frame

`judge(tape)` returns the first frame where the last piece of the puzzle has locked and met the goal. Return `null` for a free game, a failed finish, or an incomplete run.

Create one `player(tape)` and seek forward through frames 1 to `tape.frames`. Read `world.locks` and `world.last` each time. The puzzle ends on piece number `puzzle.queue.length`. An earlier success does not finish the run. Extra empty frames after the win cannot add time to it.

## Try it in play

Load **T pocket**. Turn clockwise, slide to the floor, turn clockwise again and drop. Check the spin and the number of lines. Restart and hard drop without that final turn. Compare the two verdicts.

## Hints

### An empty board scored by itself

Look at the landing note. Nothing has been cleared on a brand new board.

### A mini earns the goal

Use the exact type and spin strings. A truthy string could even be `"none"`.

### Waiting after the win changes my time

Look for the earliest frame with the full lock count. An exact time belongs to the lock, not to the end of the file.
