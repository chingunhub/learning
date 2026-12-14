---
title: "A move disappears in transit"
kind: bughunt
scene: m32/d8-acks
summary: "The server has received your turn. A previous move is still waiting on the board. Your client already believes the turn has happened and takes it off the screen."
---

The server has received your turn. A previous move is still waiting on the board. Your client already believes the turn has happened and takes it off the screen.

## Reproduce it

Use **Trace** to stop the simulation between receipt and play. Compare `last` and `ack`. The example first tries to confirm while an older command is waiting, then empties that queue and tries again.

## Prove the fix

Receipt should advance last immediately. While the previous command is waiting, ack should stay at 0 and the new input must stay in the inbox. Allow one confirmation only after the old move is out of the way.

## Hints

### 1

Check which queue still has work. There is more than one queue.

### 2

A received command is a promise to act. A confirmed command has already crossed into the simulation.

### 3

Check the seat command queue before removing the first pending input and advancing the acknowledgement.
