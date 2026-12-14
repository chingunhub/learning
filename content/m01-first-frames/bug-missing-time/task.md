---
title: "The missing second row"
kind: bughunt
scene: m01/d3-make-it-fall
summary: "Two players wait exactly a second. Both have a piece due every 500 ms. One piece falls twice. The other only falls once."
---

Two players wait exactly a second. Both have a piece due every 500 ms. One piece falls twice. The other only falls once.

## Reproduce it

Open **Trace**. The inputs are four short pieces of the same second. Predict the row and the time left in the timer after each one. Follow `dropTimer` across the **second** update. Which is the first value you don't agree with?

Select **Pin run** to keep the broken recording. Close Trace, try your repair in the editor and reopen Trace. It takes you to the first recorded difference. Click the name `dropTimer` in **Values** to graph both timers on the same scale. Use the arrows above the graph to follow each change.

## Prove the fix

Keep the same interface. Both `[500, 500]` and `[330, 270, 290, 110]` should buy two rows and leave no time. Change the last 110 to 125 in the example. Before you run it, predict the new remainder.

## Hints

### 1

Watch the timer just before and just after the first drop.

### 2

Adding 330 and 270 gives you 600 ms. A single row only costs 500. Who owns the other 100?

### 3

Take the price of one row out of the timer for each row the loop buys. Keep the loop for long frames.
