---
title: "Drill: give each bot the same question"
kind: forge
workspace: rivals
env: node
summary: "Wire six specialists and a switching policy behind one decision function. Give each a fresh budget and send only inputs back to the game."
focus: ["src/choose.js"]
parts:
  - { title: "Give Stacker a turn", file: src/choose.js, symbol: stacker }
  - { title: "Dispatch a strategy", file: src/choose.js, symbol: choose }
readonly: ["preview.js"]
preview: preview.js
needs: ["m23/l18-roster"]
---

Complete `stacker(roots)` and `choose(view, face, settings = {})` in `src/choose.js`. The policy functions you've built are already imported.

### 1. Give Stacker a turn

Use `bestOf` on the roots. For a perfect clear or a resulting peak of **15 or more**, use `stackValue(move)`. Otherwise take the first nine heights and score:

- 48 for four rows, otherwise −6 per cleared row
- plus twice the lowest of the nine, minus the highest of the nine
- minus 22 per hole, 6 per unit of height at column 9, and the board's bumpiness

### 2. Dispatch a strategy

An unknown face or no legal offers gives `null`. Get `roots` from `offers(view, meter.search)` with a new `makeBudget` per call. The two optional settings are `searches` (default 7) and `finish` (default 48). Honour zero for both.

For Adaptive only, get `intent` from `adapt(view, roots, view.tactic, Math.min(12, finish))` and play its `style`. Otherwise `intent` is null and `style` is the requested face.

- **Master** takes a perfect clear by `stackValue`, then a full T clearing two or more by `masterValue`, then `blueprint(view, undefined, meter.search)` in the first seven placements with no incoming lines. Accept a full T single next. Fall back to `setUp(view, roots, 4, meter.search)`. Missing `placed` means zero.
- **Perfect** gets `view, roots, finish`. **Speed** gets `view, roots, 3, meter.search`. **Wide** and **Counter** get `view, roots`. **Stacker** just takes `roots`.

If there's a pick and `settings.consider` is provided, let that function have the final say. Replace your pick with the result of `settings.consider(view, style, roots, pick)`. This lets the next course add battle tactics without repeating the movement search.

Return `null` for no pick. Otherwise return `{ moves, style, reason, intent, work }`. Use only the pick's current `moves`. Prefer its `reason`, falling back to `'setup'` for a reply, `'clear'` for a clear or `'build'`. `work` is this meter's report.

## Try it in Play

Choose **Triple**, compare Adaptive and Speed, then take away the second full search. Why does a T in hold get more expensive to play? On **Early I**, compare Master's first decision with 4-Wide's.

## Hints

### An unknown bot gets a move

Use `cast.includes(face)`. A missing policy isn't permission to pick a default.

### My scoring callback needs the chain

`bestOf` calls its score function with a single offer. If you need to fix a second argument you can wrap it in a function like `m => masterValue(m, 0)`.

### An empty book ends the search

The book can legitimately return `null`. Keep trying lower priorities with `if (!pick)` or `pick ??= ...`. Don't return the entire book route.
