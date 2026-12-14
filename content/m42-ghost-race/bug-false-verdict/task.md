---
title: "A false verdict"
kind: bughunt
scene: m42/d11-prove-the-puzzle
summary: "The search says a two-piece challenge is impossible. Give it just one more board to examine and it finds a win."
---

The search says a two-piece challenge is impossible. Give it just one more board to examine and it finds a win.

## Reproduce it

Select **Split pair**. Set **Budget** to 1 and choose **Solve**. Repeat with 2. Watch the proof through the second drop. In **Trace**, follow what happens when a recursive call has no allowance left.

## Prove the fix

Report `limit` for the incomplete search, `solved` for the proof, and `impossible` only when every legal branch has failed. Check the zero-budget case, too.

## Hints

### 1

What evidence does the solver have when it runs out of work allowance?

### 2

Follow the value returned by the first child. The caller must tell an unfinished search from an exhausted branch.

### 3

Return the distinct string `limit` at the budget guard. Reserve null for an entire failed subtree.
