---
title: "Drill: prove it with a replay"
kind: forge
workspace: replay
env: node
summary: "Chain legal landings until the queue ends. Distinguish a winning route, a complete failure and a search that ran out of time."
focus: ["src/solve.js"]
parts:
  - { title: "Spend one expansion", file: src/solve.js, symbol: solve, cue: "function visit(" }
  - { title: "Report what you know", file: src/solve.js, symbol: solve, cue: "const answer =" }
readonly: ["preview.js","src/planner.js"]
preview: preview.js
needs: ["m42/l11-prove-the-puzzle","m42/l10-find-a-route","m41/l9-judge-the-finish"]
---

Chain legal landings until the queue ends. Distinguish a winning route, a complete failure and a search that ran out of time. Work in `src/solve.js`.

### 1. Spend one expansion

`solve(puzzle, budget)` receives a valid puzzle and a nonnegative integer budget. The nested `visit(grid, index)` returns a string of keys for a win, `null` for a fully searched loss or the lowercase string `'limit'` for an interrupted search.

Spend one unit **before** calling `routes(grid, puzzle.queue[index])`. When no unit remains, return `'limit'` immediately. The first board costs one. All branches share the same `used` count.

Try the returned choices in order. At the final piece, return `choice.path` for the first note accepted by `hit`. Earlier, visit `choice.after` with the next index. Propagate `'limit'` unchanged. Join a winning suffix to this choice’s path. Try the next choice on `null`. Only a fully explored dead end returns `null`.

### 2. Report what you know

Turn the answer into `{ status, path, used }`. The status is `'solved'`, `'impossible'` or `'limit'`. Only a solved result carries a nonempty path. Never predict success from a promising stack.

The viewer runs your solver in a supplied Web Worker so the editor stays responsive. Editing the board or choosing **Cancel** discards an unfinished search. In [the battle royale course](/learn/m28/l17-post-a-position) you'll build a worker interface yourself.

The viewer plays the path through your earlier engine and calls `judge`. If search and play disagree, investigate the two routes before publishing a challenge.

## Try it in play

Load **Split pair** and set **Budget** to 1. Search, then raise it to 2. Play the proof. Now paint a single extra block and try again.

## Hints

### One unit buys two pieces

Charge in the nested function, including its very first call. Check the budget before incrementing.

### A route contains the word limit

Handle the limit string before testing for a winning string. Never concatenate that marker.

### Only the first move gets a chance

A null suffix rejects just this choice. Return null after the loop, when all choices have failed.
