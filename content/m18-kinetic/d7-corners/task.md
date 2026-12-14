---
title: "Drill: read between four cells"
kind: forge
workspace: studio
env: node
summary: "Read four neighbouring colours safely, pack their occupancy into a number and make light respond to a hard drop."
focus: ["src/links.js"]
parts:
  - { title: "Read the neighbours", file: src/links.js, symbol: corners }
  - { title: "Encode the shape", file: src/links.js, symbol: mask }
  - { title: "Light the joins", file: src/links.js, symbol: pulse }
readonly: ["preview.js"]
preview: preview.js
needs: ["m18/l7-corners"]
---

Work in `src/links.js`. The four corner positions are always in reading order, left to right along the top, then left to right along the bottom.

### 1. Read the neighbours · `corners(grid, row, col)`

Return a four-element array containing the four original colour strings or `null`. Missing rows and columns count as empty. The first tile the preview requests starts at `(-1, -1)`.

### 2. Encode the shape · `mask(colors)`

Return the sum of **1, 2, 4, 8** at the occupied positions. Colour equality doesn't matter. Leave the array alone.

### 3. Light the joins · `pulse(age, distance)`

For ages in `[0, 320)`, return `strength(distance) / 8` multiplied by `(1 - age / 320) ** 2`. Return 0 for earlier or later ages. Use milliseconds.

Try **Four** and inspect the white stitches. Flat neighbours should join, even across colours. Diagonal neighbours must leave a gap. The next drill replaces those stitches with a curved surface.

## Hints

### At the edge of the board

Write a tiny local reader `(r, c) => grid[r]?.[c] ?? null`. Ask it for the four positions in order.

### How do four corners become one number?

Loop from 0 to 3. The weight at index i is `2 ** i`. Add it once for a filled corner.

### The glow lasts too long

Use the strength you already tested. At 160 ms the pulse has a quarter of its original value.
