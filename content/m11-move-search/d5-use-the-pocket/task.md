---
title: "Drill: branch on hold"
kind: forge
workspace: blockfall-cpu
env: node
summary: "Enumerate the legal ways to start a turn using only visible information."
focus: ["src/options.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m11/l5-use-the-pocket","m11/l4-reachable-drops"]
---

Implement `turnOptions(view)` in `src/options.js`. A view has `grid`, `piece`, `hold`, `canHold` and `next`. Return zero, one, or two records in this order.

1. If the starting pose collides, return an empty list. Otherwise include `{ piece: view.piece, hold: view.hold, next, moves: [] }` for keeping it.
2. If hold is available, get the incoming type from the pocket. An empty pocket (`null`) takes the first visible next letter. If that letter is unavailable, omit the branch.
3. Create the incoming pose with `createPiece(type)`. Skip it if the engine reports a collision. Otherwise include `{ piece, hold: view.piece.type, next, moves: ['hold'] }`.
4. Each branch's `next` shows the letters still known after its first action. Preserve the input snapshot. An occupied pocket works even with an empty preview.

In the preview switch between **Empty pocket** and **Pocket J**. Read the next letters below each well and explain why just one of the two hold cases consumes a letter.

## Try it in play

Start with **Empty pocket**. **Hide I** reduces the visible queue to just the O. Can the CPU still hold? Does it know the piece that follows? Repeat with **Pocket J**. A missing preview and an empty pocket are different conditions.

## Hints

### Holding moves both previews forward

Determine where the incoming piece came from. Slice off a letter only when that source was the queue.

### The keep branch teleports

Use the incoming `view.piece` directly for keep. Spawning belongs to the hold branch.

### A losing swap still appears

Check the new spawn against `view.grid`. It may overlap a block that the original pose misses.

### Repeating a search changes the answer

Use `slice` for preview copies. Calling `shift` on the view changes the next search.
