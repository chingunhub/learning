---
title: "Drill: turn an opening diagram into legal inputs"
kind: forge
workspace: rivals
env: node
summary: "Read an opening diagram, recognise partial progress and search only moves that land on its marked squares."
focus: ["src/book.js"]
parts:
  - { title: "Check the diagram", file: src/book.js, symbol: missing }
  - { title: "Build the opening", file: src/book.js, symbol: fromBook }
readonly: ["preview.js","src/layouts.js"]
preview: preview.js
needs: ["m21/l9-opening-book"]
---

Implement `missing(grid, rows)` and `fromBook(view, book = layouts)` in `src/book.js`. Read `src/layouts.js` for examples. Each pattern has a `name` and four ten-character `rows`. Each letter appears exactly four times. The patterns never complete a row on the way to the target.

### 1. Check the diagram

`missing` returns `null` for a well shorter than four rows, any block above the bottom four rows, any occupied dot or any partially occupied letter. Otherwise return the letters still required, once each, in the order you first read them from the top left. Return `[]` when the pattern is already built. Ignore the colour of occupied cells.

### 2. Build the opening

Try the patterns in order. Skip incompatible or completed patterns. Also skip a pattern needing more placements than the current piece and preview combined.

For one pattern, give `offers` a search function that returns only `straightDrops` covering four marked cells of the correct letter. Restrict this to letters that are missing. Let `offers` handle hold, then use `move.after` for the next step.

Return `{ name, plan }` for the first complete sequence. The plan is an array of offers in play order. Return `null` if none work. Don't edit the view or claim a perfect clear.

## Try it in Play

Select **Bag 19** and watch the pocket. Rewind to see how the O gets its shelf. Add a starting block high above the picture. Does your bot admit the opening is gone?

## Hints

### Empty targets vanish from my book

Use a Map so you can walk the letters in insertion order. Record marked cells even when they're empty.

### How deep can the opener go?

Write a helper that takes a view and a number of pieces left. The number decreases by exactly one on each move because every legal placement fills a whole group.

### The last move gets rejected

An empty array is a successful tail when nothing is left to build. Test for that before rejecting a missing next view. A failed branch returns null.
