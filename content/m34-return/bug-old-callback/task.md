---
title: "The cancelled retry wins"
kind: bughunt
scene: m34/d17-try-once
summary: "A player leaves one room and reconnects to another. A callback from the earlier room runs late and opens the new connection too soon. The real retry then does nothing."
---

A player leaves one room and reconnects to another. A callback from the earlier room runs late and opens the new connection too soon. The real retry then does nothing.

## Reproduce it

**Trace** uses a manual clock. It deliberately holds on to callbacks after cancellation so you can fire one out of order. Watch `job` when the old callback runs. Which attempt owns that value?

## Prove the fix

The cancelled callback must produce zero opens. Running the current one should produce exactly one. Try the reverse order and a duplicate callback. Keep a single outstanding retry and the same delay schedule.

## Hints

### 1

Even a cancelled callback may already have been handed to this test clock.

### 2

A nonempty job tells you that someone is waiting. It does not tell you which attempt is waiting.

### 3

Compare the tag captured at scheduling time with the current generation before touching the job.
