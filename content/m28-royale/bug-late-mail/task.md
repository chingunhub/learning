---
title: "A worker delivers yesterday’s move"
kind: bughunt
scene: m28/d17-post-a-position
summary: "A rival is thinking when garbage lifts its board. The worker finishes the old search and its move gets accepted on the new position. All the message IDs seem to match."
---

A rival is thinking when garbage lifts its board. The worker finishes the old search and its move gets accepted on the new position. All the message IDs seem to match.

## Reproduce it

Run **Trace**. The job and reply agree about the seat, the version and the ticket. Look at the third participant in that conversation. Which copy of the version is allowed to change while the worker is busy?

## Prove the fix

Accept the original reply on the original position only. Try a second job on the same version with a different ticket, a human takeover and a seat that has topped out.

## Hints

### 1

Write down the three versions at the exact instant the reply is checked.

### 2

The worker can accurately repeat everything it saw and still be out of date.

### 3

Compare the live seat version with the requested version as well as the requested version with the reply.
