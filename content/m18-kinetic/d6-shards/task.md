---
title: "Drill: break the right thing"
kind: forge
workspace: studio
env: node
summary: "Choose one source for each burst, give the fragments predictable motion and scrub them backwards without losing the originals."
focus: ["src/shards.js"]
parts:
  - { title: "Choose what breaks", file: src/shards.js, symbol: makeBurst }
  - { title: "Place one fragment", file: src/shards.js, symbol: sample }
readonly: ["preview.js","launch.js"]
preview: preview.js
needs: ["m18/l6-shards"]
---

In `src/shards.js` the supplied `launch(cell, index)` makes a repeatable launch record from a coloured cell. See `launch.js` to change the feel in a later experiment. `badge(length)` returns **coloured cells** around the counter.

### 1. Choose what breaks · `makeBurst(note)`

Pick the first matching source. Map its cells through `launch` with index 0, 1, 2… in the selected order.

1. `note.perfect` → all `note.cells`.
2. `note.spin !== 'none'` → `pieceCells(note)` with `color: note.color` added to each result.
3. `note.broke > 0` → `badge(note.broke)`.
4. `note.rows === 4` → cells in columns **0 and 9** from `note.cells`.
5. Otherwise return an empty array.

### 2. Place one fragment · `sample(fragment, age)`

Work in milliseconds first. Subtract `fragment.delay` from the age. Before launch and at or beyond `fragment.life`, return `null`. Convert elapsed time to seconds in `t`.

Return `{ x, y, angle, alpha }`. Use the equations below. A fragment stores `x, y, vx, vy, spin, delay, life, color`.

```js
x = fragment.x + fragment.vx * t
y = fragment.y + fragment.vy * t + 10 * t * t
angle = fragment.spin * t
alpha = (1 - elapsed / fragment.life) ** 2
```

Leave both inputs alone. In **Spin**, drop and scrub from 0 to 300 ms. Switch to **Perfect** and compare. If the system prefers reduced motion, turn **Still** off for this experiment.

## Hints

### Which cells should shatter?

Choose a single source list with early returns or an `if / else if` chain. A spin note is shaped enough like a piece for `pieceCells(note)`.

### The shards launch in the wrong order

`cells.map(launch)` supplies both the cell and its index. Filter the edges **before** mapping.

### The pieces fly off too fast

Use milliseconds for the lifetime fraction, seconds for velocity and acceleration. Reconstruct the position from the saved launch each time.
