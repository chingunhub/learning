---
title: "The Zone steals two lines"
kind: bughunt
scene: m26/d9-quarter
summary: "You activate the Zone with 14 lines of charge. The timer gives you two quarters. The two extra lines are gone when you come back."
---

You activate the Zone with 14 lines of charge. The timer gives you two quarters. The two extra lines are gone when you come back.

## Reproduce it

Try **Trace** with 11, 12 and 14 lines. Read the charge immediately after pressing the button. One quarter costs six lines. The clock starts at 2500 ms in this example.

## Prove the fix

At 14, the clock should run for 10 seconds with 2 charge left in reserve. Activating during the Zone should leave the existing timer alone. Verify that a charge of five still cannot start the Zone.

## Hints

### 1

Compare the charge received to the charge actually spent.

### 2

The timer has the correct number of quarters. How many lines do those quarters buy?

### 3

Subtract six times the number of quarters from the existing charge.
