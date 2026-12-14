---
title: "Twenty invisible cells"
kind: bughunt
scene: m17/d2-let-go
summary: "The Perfect rehearsal clears both rows and the next piece arrives immediately. The score is right. The effect says it has zero cells to draw."
---

The Perfect rehearsal clears both rows and the next piece arrives immediately. The score is right. The effect says it has zero cells to draw.

## Reproduce it

Choose **Perfect** in the preview and press **Drop**. Confirm the report at the bottom. Then open **Trace** and find the last point where the game still knows which rows were full.

## Prove the fix

The cue should hold 20 coloured cells, the game should be playing, and an immediate second call should produce no new cue. Check a placement that clears nothing too. Keep the next piece responsive.

## Hints

### 1

Trace game.clearing as well as the event queue. They have different lifetimes.

### 2

Advancing the engine can change which rows exist. When is it still possible to take a picture?

### 3

Capture the cells before the first update. Keep that array until you have the note.
