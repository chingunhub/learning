---
title: "Drill: keep the quiet frames"
kind: forge
workspace: replay
engine: blockfall
libraries: { cpu: blockfall-cpu }
env: node
summary: "Record a run from its starting position. Capture exactly when a player presses a key, including the pauses between commands."
focus: ["src/tape.js"]
parts:
  - { title: "Save a starting point", file: src/tape.js, symbol: newTape }
  - { title: "Put a key on the clock", file: src/tape.js, symbol: write }
readonly: ["preview.js","src/rules.js","workbench.js","workbench.css","fixtures.js","fields.js","surface.js","workshop.js","handoff.js"]
preview: preview.js
needs: ["m39/l1-start-the-tape","m04/l8-bag-and-queue"]
---

Record a run from its starting position. Capture exactly when a player presses a key, including the pauses between commands. Work in `src/tape.js`.

### 1. Save a starting point

`newTape(start)` returns `{ start, frames: 0, events: [] }`. Keep your **own copy** of the starting data. A start holds a seed and either a puzzle with rows, a queue and a goal, or `null` for an ordinary bag. A turn-based duel also remembers a round count. Try changing one row in the editor after you record. The old recording must still describe its original board.

### 2. Put a key on the clock

`write(tape, key)` mutates this tape by one frame. Add one to `frames` even on `null`. Only a real command adds an event, `{ frame, key }`. Frame 0 is the starting position, so the first input belongs at frame 1. A blocked move is still an input.

Write `'L'`, `null`, `null` and `'X'`. The events should be at 1 and 4. Give the recording a quiet ending and watch what changes.

## Try it in play

Choose **Left**, **Wait 10** and **Drop**. Read the 12 squares. Dots mark the ten quiet frames. Check the last entry in `tape.events` and the two marks in the strip. The second should be on frame 12. Try recording again with **Reset**. In the next drill the same controls will move a piece.

## Hints

### A board follows my edits

A spread of the start only copies the outside. Try `structuredClone(start)` and give each tape its own array.

### My first mark says zero

Count this frame before you store its number. Frame zero belongs to the empty recording.

### Time skips ahead

Increment the count outside your test for `null`. Only the push into the array belongs inside it.
