---
title: "A door that only trusts feet"
kind: bughunt
scene: m14/d4-wire-the-plates
summary: "An explorer holds a plate and the door opens. Leave a crate in exactly the same place and it slams shut."
---

An explorer holds a plate and the door opens. Leave a crate in exactly the same place and it slams shut.

## Reproduce it

Open **Trace**. Channel a has two plates, at cells 1 and 2. Try two actors, then one actor and a crate. Which collection has already changed before the code reaches the first plate?

## Prove the fix

Both arrangements must open channel a. Remove the crate and the second plate is empty, so the door should shut again. A channel with no plates must stay off.

## Hints

### 1

Ask which cells the actors and boxes occupy together.

### 2

Trace the construction of the set used for each membership test.

### 3

Build one set from both arrays. Spread the individual positions into that set.
