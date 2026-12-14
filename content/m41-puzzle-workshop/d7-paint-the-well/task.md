---
title: "Drill: paint the bottom eight rows"
kind: forge
workspace: replay
env: node
summary: "Give the practice board a brush, an eraser and a way to build a narrow well quickly."
focus: ["src/brush.js"]
parts:
  - { title: "Paint a stroke", file: src/brush.js, symbol: paint }
  - { title: "Push up one row", file: src/brush.js, symbol: lift }
readonly: ["preview.js"]
preview: preview.js
needs: ["m41/l7-paint-the-well","m40/l4-second-take","m01/l1-the-grid"]
---

Give the practice board a brush, an eraser and a way to build a narrow well quickly. Work in `src/brush.js`.

### 1. Paint a stroke

`paint(rows, cells, ink)` takes eight strings of ten cells each. The first string is the top of the editor. Its first character has address `[0, 0]`. A stroke is a list of `[row, column]` pairs. The ink is `'#'` for a block or `'.'` to erase.

Return a new array containing the whole stroke. Ignore negative, fractional and out-of-bounds addresses. Multiple visits to the same square should set it to the same ink. Keep the input rows intact for Undo.

### 2. Push up one row

`lift(rows, hole)` moves the board up one row. Insert a line of blocks at the bottom with one empty cell at the zero-based column `hole`. Return `null` if that would lose a filled cell at the top or if the hole is not an integer column inside the well. The supplied `BLANK` string is ten dots.

## Try it in play

Open **Workshop**, drag across several cells and undo the stroke. Set the gap to 4 and add four rows. Paint a cell in the top row and try adding one more.

## Hints

### Only one square survives a drag

Use the latest version of that row in your new array for each change.

### The rightmost cell shifts the row

Combine the part before column c, one new character, and everything starting at c + 1.

### My well grows taller

The next board has the last seven old rows plus exactly one new row. Check the first row before slicing it away.
