---
title: "The rest of the attack disappears"
kind: bughunt
scene: m25/d6-packets
summary: "Three lines arrive from one opponent, five from another. You cancel four lines. Your opponent gets nothing, but your incoming meter still loses all eight."
---

Three lines arrive from one opponent, five from another. You cancel four lines. Your opponent gets nothing, but your incoming meter still loses all eight.

## Reproduce it

Run **Trace** one packet at a time. Track how much power is left when you meet the second packet. Look at the next packet’s original sender, time and gap.

## Prove the fix

Four cancelled plus four pending must account for all eight incoming lines. Keep the surviving packet’s original sender, time and gap. Try cancelling more than eight and check where the surplus goes.

## Hints

### 1

Track the defence spent on each packet.

### 2

Part of the second packet can survive, even if it was the last packet touched.

### 3

A packet is gone only when its entire line count is covered. Carry forward the difference for a partial cancellation.
