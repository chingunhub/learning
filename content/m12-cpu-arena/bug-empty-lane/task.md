---
title: "A missing run changes the mean"
kind: bughunt
scene: m12/d8-paired-seeds
summary: "A challenger finished one trial and gained four lines. While two other trials are still running, the dashboard claims the improvement is only 1.33 lines."
---

A challenger finished one trial and gained four lines. While two other trials are still running, the dashboard claims the improvement is only 1.33 lines.

## Reproduce it

Run **Trace**. Check the actual seed pairs and write their differences down. Predict the total and mean separately. Which part of the report first disagrees?

## Prove the fix

For the one completed pair the difference and its mean should both be 4. Add a second finished challenger with an equal score. The mean should halve. A report with no pairs should leave the mean null.

## Hints

### 1

The report contains the actual comparisons. Count those before calculating an average.

### 2

Each value in the numerator needs one matching contribution to the divisor.

### 3

Use the length of the list of finished pairs. Leave the empty case guarded.
