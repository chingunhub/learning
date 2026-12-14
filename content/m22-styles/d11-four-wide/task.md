---
title: "Drill: measure a wall you can spend"
kind: forge
workspace: rivals
env: node
summary: "Count the rows a four-wide player can actually use. Separate the height of a wall from the length of a possible combo."
focus: ["src/lanes.js"]
parts:
  - { title: "Read the shaft", file: src/lanes.js, symbol: lanes }
  - { title: "Value a builder", file: src/lanes.js, symbol: wallValue }
readonly: ["preview.js","styleLab.js"]
preview: preview.js
needs: ["m22/l11-four-wide"]
---

Implement `lanes(grid)` and `wallValue(move)` in `src/lanes.js`. This bot always uses wall columns 0–5 and lane columns 6–9.

### 1. Read the shaft

Return `{ ready, residue, rough, holes, peak }`.

### 2. Value a builder

- `ready` counts consecutive rows from the floor in which all six **wall** cells are occupied.
- `residue` counts **occupied cells** anywhere in the four-column lane, including ones above the wall.
- `rough` sums the absolute height differences of the five neighbouring pairs inside the wall.
- `holes` is the total from `measure`. `peak` is the maximum height on either side.

## Value a builder

Call `lanes(move.grid)`. Give four points per ready row. Subtract three per unit of roughness, 24 per hole, three per unit of peak and 40 for each line already cleared by this move.

Charge nothing extra for a residue of three. Charge 15 if it is smaller and 60 if larger. We'll only use this mark while we're building.

## Try it in Play

Look at the first route on **Wall of 8**. Turn on **Edit starting cells** and remove the leftmost square in the bottom row. Why does **ready** fall all the way to zero? Look for a route that repairs it.

## Hints

### Measuring the wall from below

`row.slice(0, 6)` stops just before column six. Combine `includes(null)` and `break` to leave a bottom-up loop.

### The well distorts the roughness

Read the heights from `measure(grid)`. Walk the adjacent pairs whose right member is column 1 through 5.

### When do leftover cells cost points?

Use a separate variable for the extra charge. Exactly three residual cells avoid it entirely.
