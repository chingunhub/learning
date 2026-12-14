---
title: "Drill: return a playable proof"
kind: forge
workspace: rivals
env: node
summary: "Use depth-first search to find a perfect clear. Distinguish an exhausted budget from an exhausted tree."
focus: ["src/finish.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m21/l7-proof"]
---

In `src/finish.js` write the body of `visit(state, remaining)` inside `finish`. The public function returns `{ status, plan, used, hits }`. The optional key belongs to the next lesson. Two helpers already handle the bookkeeping for it.

## The order matters

1. If there's no view or `lengths(state.grid, remaining)` is empty, return `null` for this branch. That costs no expansion.
2. If `known(state, remaining)`, return `null`. If `used >= budget`, return the string `'limit'`.
3. Spend one by increasing `used`. Call `expand(state)` **once**. If any offer is perfect, return a one-element array holding the first such offer.
4. In list order, visit each `move.after` with one fewer turn. Propagate `'limit'` immediately. For a successful child, return a new list with `move` before its plan.
5. If every child failed, call `remember(state, remaining)` and return `null`. Never record a limit as a failure.

The caller supplies a non-negative integer budget. Don't change its view, any offer, or a child's plan.

## Try it in Play

On **Two turns**, compare one search with two. Replay the moves that prove the answer. Select **Dead end** and increase the budget until the search can say something stronger than “I ran out of time.”

## Hints

### What can the child search return?

A successful child returns an array, failure returns null, and the budget sentinel is a truthy string. Check the string before spreading an answer.

### A one-move finish spends too much

Use `choices.find(move => move.perfect)` before the recursive loop. It costs no additional expansion.

### The search gives up after one path

Return a failure only after trying all the children. Returning null from inside a loop can turn a depth-first search into a single guess.
