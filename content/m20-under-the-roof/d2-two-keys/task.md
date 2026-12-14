---
title: "Drill: keep a second way in"
kind: forge
workspace: rivals
env: node
summary: "Separate the set of poses to expand from the set of outcomes to report."
focus: ["src/arrivals.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m20/l2-two-keys"]
---

Build `arrivals(grid, piece)` in `src/arrivals.js`. Return one `{ piece, spin, moves }` for each distinct lock. The piece is at rest. The final input is `'drop'`. A route must replay to those exact cells with that spin.

## Search

Use an array queue and a head index. A node has the three fields from `advance`, plus `parent` and `input`. The start has no parent, no input and both flags false. For each queued parent, try every input in `STEPS`. Skip rejected moves. A sideways move or rotation can still work when down fails.

Keep the search finite. Ignore poses whose **box** starts above row −4. If the starting pose is out of range or collides, return `[]`. Only **report** locks whose four occupied cells are all at or below row 0.

## Admit a node

Use a helper for the start and each legal child.

- If `[row, col, rotation]` is new, queue it once. Remember it at insertion.
- Even on a repeated pose, test whether the cell shape one row below would collide. At rest, ask `spinKind` with the incoming evidence.
- Keep a single record for each `landingKey(piece)` plus spin. The supplied `inputs(node)` follows the parents and adds the final drop.

## Try it in Play

Select **Same four cells** and compare the number of routes with the number of shapes. Switch to **Triple**. Rewind the highlighted spin and watch the turn that gets under the roof.

## Hints

### Is this pose on the floor?

Changing a row on a copy is enough to ask the collision question. You needn't spend a full drop search on each node.

### The spin disappears when poses match

Never return just because the pose was visited. Put only the two lines that mark and queue inside that condition.

### The route contains one extra input

Use `[...landings.values()]` to return a list of results from a map. If the first input is undefined, stop the parent walk before including the root.
