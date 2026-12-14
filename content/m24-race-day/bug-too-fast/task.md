---
title: "Sprint past the finish"
kind: bughunt
scene: m24/d1-finish-line
summary: "The finish banner appears for a runner who clears exactly 40 lines. A player on 38 finishes with a four-line clear, sees a full bar and keeps playing."
---

The finish banner appears for a runner who clears exactly 40 lines. A player on 38 finishes with a four-line clear, sees a full bar and keeps playing.

## Reproduce it

Open **Trace** and compare the progress bar with the result at each line count. Can the bar be right while the finish banner is wrong? Try a race to seven lines instead of 40.

## Prove the fix

Both 40 and 42 should finish. Preserve the actual number of lines. Check that a timed run still ends on its deadline and that free play has no finish line.

## Hints

### 1

Compare the two functions on the same run at 42 lines.

### 2

The game changes the count by as many as four at once. It may never visit 40.

### 3

Treat the goal as a lower bound when checking whether the race finished.
