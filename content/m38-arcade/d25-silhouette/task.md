---
title: "Drill: trace a hollow landing guide"
kind: forge
workspace: modes
env: node
summary: "Turn neighbouring landing cells into one clean silhouette and personalise the appearance of garbage without changing the rules."
focus: ["src/sight.js"]
parts:
  - { title: "Find outside edges", file: src/sight.js, symbol: outline }
  - { title: "Trace the outline", file: src/sight.js, symbol: draw }
  - { title: "Mark the obstacles", file: src/sight.js, symbol: studs }
readonly: ["preview.js","options.js"]
preview: preview.js
needs: ["m38/l25-silhouette"]
---

Complete `src/sight.js`. Make two small descriptions that the canvas renderer can use at any zoom.

### 1. Find outside edges

`outline(cells)` gets distinct `{ col, row }` landing cells. Return one `[x1, y1, x2, y2]` array per exposed unit edge, with **no shared edges**. Use grid corners. Either direction and any order are fine. Don't join collinear edges or edit the cells. Try `Trace` with a two-cell example first.

### 2. Trace the outline

`draw(ctx, segments, pitch)` begins one path, uses `moveTo` then `lineTo` for each scaled segment and calls `stroke` once. Even an empty path gets a begin and a stroke. The caller supplies the colour and line thickness.

### 3. Mark the obstacles

`studs(grid, garbage)` returns `{ col, row }` for every exact match to the garbage value, top to bottom, left to right. Leave the source untouched.

Open **Options** and try the Outline guide and Stripes. Pick Dig, launch it and make sure the slashes end at every gap. Try the other guides too.

## Hints

### My outline points the wrong way

Write the four possible edges of one cell on paper first. Rows increase towards the bottom.

### Edges show up inside a piece

The right edge is visible when no cell occupies `(col + 1, row)`. A diagonal neighbour never hides an edge.

### How do the segments reach the canvas?

`for (const [a, b, c, d] of segments)` gives the four coordinates of each line.
