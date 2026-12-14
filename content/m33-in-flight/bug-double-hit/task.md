---
title: "A second impact with no second drop"
kind: bughunt
scene: m33/d13-heard-it-once
summary: "You hear a hard drop twice, but the score and replay both show one landing. It gets worse when the server sends overlapping batches of recent effects."
---

You hear a hard drop twice, but the score and replay both show one landing. It gets worse when the server sends overlapping batches of recent effects.

## Reproduce it

In **Trace** the sound player records IDs. Listen on paper to the first batch. Which sounds should a second batch containing the same last ID add? Now try the first batch of a rematch.

## Prove the fix

Hear 1, 2 and 3 once each in the first game. Hear 1 again in the second. An older batch from the first game must stay quiet. Keep the option that silently catches up on reconnection.

## Hints

### 1

There is no need to change the event history or to give up retransmission.

### 2

Look at the boundary between IDs the receiver has already heard and the next unheard one.

### 3

The last ID itself has already played. Skip it as well as smaller IDs in the same round.
