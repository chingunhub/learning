---
title: "The ghost of a move"
kind: bughunt
scene: m27/d15-take-over
summary: "You take over from a CPU just before a hard drop. You move the piece yourself. When you hand control back, the CPU finishes a move it planned for the old position."
---

You take over from a CPU just before a hard drop. You move the piece yourself. When you hand control back, the CPU finishes a move it planned for the old position.

## Reproduce it

**Trace** arms a short route, then changes pilot twice without advancing the game clock. Watch `program` and the seat’s version. When could the old plan first become invalid?

## Prove the fix

Both handoffs must leave the seat free for a new plan. A worker returning an old decision needs to see a different version, even if you handed the seat straight back. Keep the piece in place.

## Hints

### 1

Changing who controls the seat and cancelling old decisions are two jobs.

### 2

Read the helper that runs when a route is no longer valid. Look at all the fields it changes.

### 3

Use forget(seat) on every change of pilot. Remember the command queue and the held directions as well.
