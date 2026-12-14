---
title: "A suspicious shuffle"
kind: bughunt
scene: m04/d8-deal-the-pieces
summary: "A tester deals two letters again and again. Every single time, the letters swap places. There are no missing pieces and no duplicates."
---

A tester deals two letters again and again. Every single time, the letters swap places. There are no missing pieces and no duplicates.

## Reproduce it

Press **Trace**. Try random values of 0 and 0.99. You should be able to see either order, even with a list of length two. Which positions can the first swap really reach?

## Prove the fix

For this shuffle, a number close to 1 must allow an item to swap with itself. Test three and seven pieces too. Keep the input unchanged and use only the random function you receive.

## Hints

### 1

A valid bag can come out in its original order.

### 2

When i is 1 the other index can be 0 or 1. What values can Math.floor produce?

### 3

A random value is strictly below 1. To reach an index of i, the size of the interval before flooring must be i + 1.
