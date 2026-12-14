---
title: "One match, two wins"
kind: bughunt
scene: m35/d21-one-result
summary: "A ranked game ends. Two different parts of the room notice the result. The winner’s history now shows two wins and the loser pays twice."
---

A ranked game ends. Two different parts of the room notice the result. The winner’s history now shows two wins and the loser pays twice.

## Reproduce it

Open **Trace**. Two equally rated players finish one match. Inspect the first award. Run the settlement a second time on the very same room. What can the second caller see that tells it the first has already finished?

## Prove the fix

One win moves these ratings to 1016 and 984. Repeating settlement should return null and leave the two records untouched. A different room should still be able to settle its own match.

## Hints

### 1

The rating formula worked the first time. The report concerns how often it ran.

### 2

Should a room, a player, or a single call remember that this result was paid?

### 3

Set the room’s paid flag after validating the outcome and before changing either player.
