---
title: "Drill: build high, then keep the combo alive"
kind: forge
workspace: rivals
env: node
summary: "Switch between construction, a combo and emergency play using the actual board. Count ways to continue a clear."
focus: ["src/wide.js"]
parts:
  - { title: "Count continuations", file: src/wide.js, symbol: continuation }
  - { title: "Build or spend", file: src/wide.js, symbol: wide }
readonly: ["preview.js"]
preview: preview.js
needs: ["m22/l12-cash-in"]
---

Implement `continuation` and `wide` in `src/wide.js`. The incoming count is an estimate of pressure. No garbage is inserted by either function. Never sort `roots` in place.

### 1. Count continuations

`continuation(move, depth = 2)` returns zero without an `after` view. Otherwise get `offers(move.after, straightDrops)`. A good reply clears exactly one row and leaves a residue of three.

Let `n` be the number of good replies capped at four. Return `n` at depth one or if it is zero. At depth two, call `continuation(reply, 1)` for the first four good replies. Return `n + 6 + 3 * bestChild` where `bestChild` is the largest result.

### 2. Build or spend

`wide(view, roots, target = 12)` returns a chosen offer with a `reason`. Return `null` without roots. Prefer the highest `stackValue` perfect clear immediately, with reason `'clear'`.

Danger means `peak + incoming >= 16`. Missing `incoming` and `combo` count as zero. Try to spend when in danger, when `ready >= target` or during an active combo.

- Among clears use `stackValue`. On a single that keeps three lane cells, add `12 + 3 * continuation(move)`. In danger add another 12 per cleared line.
- Return the winner with `'combo'` or, in danger, `'escape'`. If there's no clear in danger, use the best ordinary `stackValue` with `'escape'`.

**If you keep building**

Keep non-clears if there are any, or use all roots. Grade each with `wallValue`, sort highest first and try the best six. With no next view, use the immediate grade. Otherwise use 35% of that grade **plus** the best `wallValue` from `offers(move.after, straightDrops)`, using −500 for the missing reply if the list is empty.

Take the first winner on ties. Use reason `'build'`.

## Try it in Play

On **Wall of 11**, lower the target one step. Which move changes? Switch to **Keep a combo**. Does the bot abandon the combo when the tower falls below the target?

## Hints

### My forecast runs forever

Filter the good replies before taking a slice. In the recursive call pass 1 explicitly, so it can't keep looking forever.

### Which singles deserve a second look?

Inside a scoring function you can keep a running total or return the sum of the three terms. Only evaluate a continuation on a single that keeps three cells.

### The shortlist changes my original moves

Use `map` to attach the current grade to copies before sorting. Reuse `bestOf` for both the shortlist and the forecast.
