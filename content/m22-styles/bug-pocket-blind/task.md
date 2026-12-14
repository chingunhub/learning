---
title: "Speed Demon ignores a held T"
kind: bughunt
scene: m22/d13-six-three
summary: "The bot sees a full T-spin double from the active T. Swap the T into the pocket and put an O on screen. It keeps stacking even though exactly the same spin is available."
---

The bot sees a full T-spin double from the active T. Swap the T into the pocket and put an O on screen. It keeps stacking even though exactly the same spin is available.

## Reproduce it

**Trace** has a short path to a real spin setup. The ranker already calculated the legal moves. Look for a route beginning with `hold` before and after the spin filter. There is no incoming attack and the setup budget is zero.

## Prove the fix

The decision should be a spin. It must play hold first and clear two rows. Compare with holding disabled. Check that a guaranteed perfect clear or a board in danger can still take precedence.

## Hints

### 1

The active piece and the one that actually lands can differ.

### 2

A move in the candidate list has its own piece and its own inputs. Which one tells you the type that will lock?

### 3

Check the type on each offer when filtering full T spins.
