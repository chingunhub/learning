---
title: "Eleven frames gone missing"
kind: bughunt
scene: m39/d1-start-the-tape
summary: "The recorder gets both commands right. After a long pause, the second one fires almost on top of the first."
---

The recorder gets both commands right. After a long pause, the second one fires almost on top of the first.

## Reproduce it

Press **Reset**, **Left**, **Wait 10**, **Drop** and **Wait 10**. Check the frame counter after each wait. In **Trace**, watch what a single quiet frame does to the tape.

## Prove the fix

Keep two marks at 1 and 12. The strip should end at frame 22, with ten frames of silence after the drop. Try an entire run without touching a piece.

## Hints

### 1

Compare elapsed time with the number of events. Can one change without the other?

### 2

Follow one call whose key is null. Which line gets skipped?

### 3

Count each call to write. Put only the event insertion behind the condition.
