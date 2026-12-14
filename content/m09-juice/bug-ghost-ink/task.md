---
title: "The score fades with the shards"
kind: bughunt
scene: m09/d26-chain-meter
summary: "The last shard of a broken chain is almost transparent. So is the score drawn right after it. The score has no animation of its own."
---

The last shard of a broken chain is almost transparent. So is the score drawn right after it. The score has no animation of its own.

## Reproduce it

Run **Trace**. Advance to the end of the run. The first yellow bar shows the score at the start of the frame. A shard then draws three quarters of the way through its life. The second bar represents the next painter. Click either bar to revisit its drawing call. Does changing the shard’s age affect the score?

## Prove the fix

Expect 0.25 for the shard and 1 for the next painter. Try two shards of different ages. They should each have their own opacity and the next painter should still start at 1.

## Hints

### 1

Inspect the context after drawFx has returned.

### 2

The last effect stopped drawing. Which of its settings is still on the context?

### 3

Restore the expected globalAlpha after the effect loop. The game draws ordinary objects at full opacity.
