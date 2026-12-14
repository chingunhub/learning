---
title: "Drill: turn a roof into an opening route"
kind: forge
workspace: rivals
env: node
summary: "Give Master the opening book you built for Perfect. Reserve the T and check the promised finishing spin."
focus: ["src/blueprint.js"]
readonly: ["preview.js","matchLab.js","src/roofs.js"]
preview: preview.js
needs: ["m23/l15-blueprint"]
---

Implement `blueprint(view, book = roofs, search)` in `src/blueprint.js`. The drawings are read-only. Each is a four-row partial opening with no T in it. Return `null` when nothing is proved.

1. Look at the active letter, hold and visible queue. Reject the attempt if there is no T anywhere in them.
2. For each drawing in order, ask `fromBook(view, [shape])` to construct it. Skip failed attempts. Get the final offer from the successful plan.
3. If its `after` view exists, the next piece or hold must be T. If exhausted, the visible T must be in hold because none of the target groups spend it.
4. Use `offers` and the supplied `search` on the resulting grid with a new T, `canHold: false`, empty hold and empty queue. Select the strongest full spin clearing at least two rows using `masterValue`. Skip this pattern if there is none.
5. Build `finish` from the winning T inputs. Prefix `'hold'` unless the next active piece is known to be a T.

Return a copy of the **first construction offer** with `reason: 'blueprint'`, the pattern's `name`, `finish` and a `route` containing all the construction inputs followed by the finishing ones. This route is a flat list of strings.

## Try it in Play

On **Early I**, select **Whole opening**. Step backwards from the final spin. Now select **First move** and check that the game only gets the first commitment. Remove the T by switching to **No T**.

## Hints

### The first blueprint fails

An array with a single shape lets you keep control of the outer loop. A bad finish should make you try the next shape.

### The finishing T will not fit

Pass the optional movement search to `offers` for the final T. Use `createPiece('T')` so the rotation and spawn column are correct.

### How do I replay the whole opener?

Use `plan.flatMap(move => move.moves)` for all the construction commands. Spread the resulting array and the finishing commands into the same list.
