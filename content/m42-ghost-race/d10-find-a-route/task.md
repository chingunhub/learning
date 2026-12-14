---
title: "Drill: search the buttons"
kind: forge
workspace: replay
env: node
summary: "Explore the inputs a player could really press. Keep a spin and an ordinary arrival distinct even when the cells match."
focus: ["src/routes.js"]
parts:
  - { title: "Remember why a pose matters", file: src/routes.js, symbol: poseKey }
  - { title: "Keep one proof per landing", file: src/routes.js, symbol: routes }
readonly: ["preview.js","src/steps.js"]
preview: preview.js
needs: ["m42/l10-find-a-route","m41/l9-judge-the-finish","m11/l4-reachable-drops"]
---

Explore the inputs a player could really press. Keep a spin and an ordinary arrival distinct even when the cells match. Work in `src/routes.js`.

### 1. Remember why a pose matters

`poseKey(node)` returns a string identifying the piece’s `row`, `col`, `rotation`, plus `node.turned` and `node.kicked`. The well and type are fixed inside this search. Leave the path out. Visiting the same state by a longer route should never send the queue round in circles.

### 2. Keep one proof per landing

`routes(grid, type)` returns an array of landing objects, in discovery order. Open the supplied `src/steps.js` beside your file.

1. Start with `spawn(grid, type)`. Return `[]` on a blocked spawn. Add the first node to a queue and its pose key to a set.
2. Visit nodes from the front. `landing(grid, node)` returns `null` in the air. At rest it returns `{ id, path, note, after }`. Keep only the **first** result for each id. A path already ends in X.
3. For each key in `INPUTS` order, try `step(grid, node, key)`. Skip a failed move or seen pose. Mark each new pose immediately and add it at the back.
4. Return your collected landings when the queue runs out. Never change the starting grid.

The adapter lets you turn after a slide to the floor. A pose can be resting and still have useful neighbours.

## Try it in play

Choose **T pocket** and **Find landings**. Select an arrival and play its buttons. Look for the path with a full spin. Compare it with a plain drop in the same well.

## Hints

### The search never ends

Search one type at a time. A string that includes the route keeps changing as you walk left and right forever.

### It misses the gap under a roof

A lock is a choice. Continue expanding a resting node so a final turn or slide can fit.

### Duplicate answers

Use a set of pose keys for work and a map keyed by landing id for results. Replacing a map value loses the first path.
