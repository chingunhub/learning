---
title: "Drill: move a crate"
kind: forge
workspace: echo-vault
env: node
summary: "Describe a walk or a legal single-crate push without changing the room."
focus: ["src/intent.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m13/l3-push-a-crate","m13/l2-take-a-step"]
---

Write `propose(room, state, actor, command, open = [])` in `src/intent.js`. `actor` is an index in `state.actors`. The arrays `actors` and `crates` hold cell addresses.

| Situation | Return |
| --- | --- |
| Wait, blocked terrain, or blocked push | `{ from, to: from, push: null }` |
| Walk onto a cell without a crate | `{ from, to, push: null }` |
| Push one crate into a free cell | `{ from, to, push: { from: to, to: beyond } }` |

Use `destination` for both steps. A crate may enter a cell only if it is passable and initially free of other crates and actors. An ordinary walk may share another actor's cell. Return a new record and keep both input arrays intact.

In **Receiving**, push the crate onto a. Try pushing farther and see which part of the proposed move fails.

## Try it in play

Press Right twice. Read the reported crate addresses, then try one more push against the wall. Compare the runner and crate with the previous beat.

## Hints

### The player walks into a stuck crate

Keep a single stay record available for a refused first or second step.

### Pushing near a corner jumps through a wall

Run the terrain rule again from the crate, in the same direction.

### Echoes cannot stand together

Only crate destinations care about existing actor occupancy.

### A later decision sees a moved crate

Describe its old and new addresses in `push`. Writing the new grid belongs to a later phase.
