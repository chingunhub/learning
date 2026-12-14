---
title: "Drill: turn a landing into garbage"
kind: forge
workspace: modes
env: node
summary: "Compute an attack independently of points. Explain the contribution of spins, consecutive clears, B2B and perfect clears."
focus: ["src/power.js"]
readonly: ["preview.js","src/rehearse.js","exchange.js","exchange.css"]
preview: preview.js
needs: ["m25/l5-send-lines"]
---

Write `power(note)` in `src/power.js`. Return `{ base, extra, charge, total }` with whole counts. `total` is their sum. Don't change the note.

A null note or a move clearing zero lines gives four zeros. Otherwise use `note.broke` as `charge` if it is at least 4. Below 4 the charge is zero.

## Base

A perfect clear overrides the rest with `base: 10` and `extra: 0`. Keep the charge.

For other clears use this table, then add one if `note.chain >= 2`.

| Spin | 1 line | 2 lines | 3 lines | 4 lines |
| --- | --- | --- | --- | --- |
| none | 0 | 1 | 2 | 4 |
| mini | 1 | 2 | 3 | 5 |
| full | 2 | 4 | 6 | 8 |

## Extra

`links` is `note.combo - 1`, with a minimum of zero. For a positive base, round `base * links / 4` down. For a zero base, award 1 at one link, 2 at five, and 3 at fifteen. Use only the highest threshold reached.

## Try it in Play

Choose **T double**. In **Setup** set previous B2B to 1 and previous combo to 4. Lock. Now use **Single** with a previous B2B of 4. The preview sets up real turns and kicks. Watch which field on the receipt changes.

## Hints

### Where do I read the chain?

The note already describes the result of the lock. Use `note.chain` for the new chain and `note.broke` for one that just ended.

### Normal clear values are shifted

A small array like `[0, 0, 1, 2, 4]` gives the ordinary base indexed by row count.

### The wrong bonus wins

Return early for zero rows, then for a perfect clear. Test the largest single threshold first.
