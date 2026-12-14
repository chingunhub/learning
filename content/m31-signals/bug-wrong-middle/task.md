---
title: "The impossible ping graph"
kind: bughunt
scene: m31/d3-round-trip
summary: "The connection panel reports a negative spread. The last three round trips were 8 ms, 101 ms and 28 ms. All three were measured correctly."
---

The connection panel reports a negative spread. The last three round trips were 8 ms, 101 ms and 28 ms. All three were measured correctly.

## Reproduce it

Run **Trace**. Follow the list of samples in arrival order and then the list used to find the median. Read the first number of each list aloud. Can the maximum of any set be smaller than the minimum?

## Prove the fix

These three observations have median 28 and spread 93. Keep the recent history in arrival order. Try a fourth response and check that the two middle values are averaged.

## Hints

### 1

The subtraction may be right. Check the order of the inputs.

### 2

A name like 101.txt might sort before 8.txt. Should a time of 101 ms sort before 8 ms?

### 3

Use a numeric comparator on a copy of the samples.
