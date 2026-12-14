---
title: "A double gets two bonuses"
kind: bughunt
scene: m06/d13-keep-score
summary: "A fresh clear earns the right score. Once a streak starts, the bonus on a double is twice what the same streak earns on a single."
---

A fresh clear earns the right score. Once a streak starts, the bonus on a double is twice what the same streak earns on a single.

## Reproduce it

Use **Trace** to compare each clear with its own base price. The combo is three previous clears. On this version of the score table each one adds 50 points to the next successful landing.

## Prove the fix

The two differences should match. Repeat with a four-line clear. A landing that clears nothing must still pay zero. Keep the amounts in the configuration file.

## Hints

### 1

Subtract the base score first. What quantities does the remaining amount depend on?

### 2

There are two rewards. One depends on the number of rows. The other depends on the number of previous successful landings.

### 3

Pay the combo bonus once per clear, independent of how many rows that clear removed.
