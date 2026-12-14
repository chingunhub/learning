---
title: "Adaptive waits for the garbage"
kind: bughunt
scene: m23/d16-adaptive
summary: "A four-wide plan looks safe at height ten. Five rows of garbage are already queued. The bot keeps building until the rows arrive. By then it is nearly out of room."
---

A four-wide plan looks safe at height ten. Five rows of garbage are already queued. The bot keeps building until the rows arrive. By then it is nearly out of room.

## Reproduce it

Run **Trace** for the same board with four incoming rows and then five. The surface has no holes. The previous tactic is still young. What should be able to interrupt it?

## Prove the fix

The first read should keep the plan. The second should trigger Counter because peak plus incoming reaches 15. Check that a guaranteed perfect clear can still win immediately.

## Hints

### 1

Ask what the height would become if none of the incoming lines were cancelled.

### 2

Read the pressure check before the minimum time spent in a style. Which threats have already reached the grid?

### 3

Include the pending amount in the peak comparison. Keep immediate perfect clears ahead of that comparison.
