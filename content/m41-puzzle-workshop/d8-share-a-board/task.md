---
title: "Drill: share a puzzle in one line"
kind: forge
workspace: replay
env: node
summary: "Compress eighty cells, a goal and a queue into a code another player can paste into the workshop."
focus: ["src/code.js"]
parts:
  - { title: "Pack ten cells", file: src/code.js, symbol: rowCode }
  - { title: "Join the fields", file: src/code.js, symbol: share }
  - { title: "Make the return trip", file: src/code.js, symbol: readCode }
readonly: ["preview.js"]
preview: preview.js
needs: ["m41/l8-share-a-board","m41/l7-paint-the-well","m40/l6-carry-a-run"]
---

Compress eighty cells, a goal and a queue into a code another player can paste into the workshop. Work in `src/code.js`.

### 1. Pack ten cells

`rowCode(row)` returns exactly two lowercase base-36 digits. Read left to right. A block contributes 1 and a dot contributes 0. The cell on the **left** has weight 512, the one on the right has weight 1. `'.........#'` becomes `'01'` and `'#.........'` becomes `'e8'`.

### 2. Join the fields

Check `validPuzzle(puzzle)`. If it fails, return `null`. Otherwise `share` returns `BF1:tag:queue:body`. The tag is `T` for a full T-spin clear or `P` for a perfect clear. The body contains all eight row codes from top to bottom with no separators. Keep empty top rows. A single horizontal I can clear `BF1:P:I:00000000000000p3`.

### 3. Make the return trip

`readCode(text)` accepts outer whitespace. Require a string with exactly the four fields above. The body must have 16 lowercase letters or digits. Each pair must fit ten bits. Convert it to ten binary characters, pad on the left and turn ones back into blocks.

Return `{ goal, queue, rows }` only if `validPuzzle` accepts it. A board must have a gap in every row and a queue of one to four uppercase piece letters. A spin queue ends with T. Return `null` for bad input. There is no promise that a valid puzzle is solvable.

## Try it in play

Copy the code for **T pocket**, erase some blocks, then paste the original code and choose **Load board**. Change its last two digits to `zz`. The workshop should refuse to replace your board.

## Hints

### The left edge becomes the right edge

Before adding the next bit, double the value so all previous cells move one place toward the high end.

### A blank row disappears

Use `padStart(2, "0")` when writing and `padStart(10, "0")` after converting back to binary.

### Some punctuation gets through

Check the entire body before using `parseInt(pair, 36)`. That function accepts a valid prefix and can ignore a bad suffix.
