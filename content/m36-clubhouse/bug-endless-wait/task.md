---
title: "A cooldown that never ends"
kind: bughunt
scene: m36/d25-room-to-breathe
summary: "A player has spent their last chat credit. The button says to wait 1.5 seconds. They try every half second, but the wait never gets shorter."
---

A player has spent their last chat credit. The button says to wait 1.5 seconds. They try every half second, but the wait never gets shorter.

## Reproduce it

In **Trace**, keep the bucket returned by each attempt. Inspect the credit after a rejected send. Would the player have been able to send by the third try if the first two attempts never happened?

## Prove the fix

The three waits should be 1000, 500 and 0 ms. Check that one more attempt at the same time has to wait again. The bucket should still cap credit after a long break.

## Hints

### 1

Track the credit earned between clicks and the credit actually spent.

### 2

A rejected message cost the player no message. What happened to the balance they had earned?

### 3

Keep all accumulated credit when the balance cannot cover the price. Subtract the price only on success.
