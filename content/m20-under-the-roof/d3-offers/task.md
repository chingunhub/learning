---
title: "Drill: attach the next turn to a move"
kind: forge
workspace: rivals
env: node
summary: "Combine the pocket, reachable locks and a simulated clear into one record a strategy can inspect."
focus: ["src/offers.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m20/l3-offers"]
---

Implement `offers(view, search = arrivals)` in `src/offers.js`. For every branch from `turnOptions(view)` call `search(view.grid, branch.piece)` once. For every result run `simulateDrop` on that piece. Skip failed drops and locks with cells above the visible well. Preserve the order of the branches and each search.

## One entry per legal offer

Use these property names. Later bots will read your list.

| Fields | Where to get them |
| --- | --- |
| `moves` | Branch inputs followed by search inputs |
| `piece, grid, cleared` | From the simulation |
| `spin` | From the search, defaulting to `'none'` when absent |
| `stats` | `measure` the board **after** clearing |
| `perfect` | Cleared at least one row and left an empty board |
| `difficult` | `isDifficult(cleared, spin)` |
| `after` | The new view described below |

If `branch.next` is empty, set `after` to `null`. Otherwise use the simulated `grid`, `branch.hold`, `canHold: true`, a fresh `piece` made from `branch.next[0]` and the remaining letters in `next`. Keep the starting view intact.

## Try it in Play

Choose **Pocket T**. Find a route that starts with hold. Rewind to the first step to see the exchange. Now choose **Empty hold**. Which letter did you spend?

## Hints

### How do branches and landings pair up?

Nest two loops so you still have the branch in scope when you construct the offer.

### Recognising difficult and perfect clears

Read `isDifficult` and `isEmptyGrid` in the engine. There is no need to duplicate those rules here.

### A second move eats the queue

`branch.next.slice(1)` makes a new array without consuming the original. Don't use `shift()` on a shared preview.
