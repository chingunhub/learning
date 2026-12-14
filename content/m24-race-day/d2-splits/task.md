---
title: "Drill: race a previous run"
kind: forge
workspace: modes
env: node
summary: "Record line checkpoints, compare times at the same distance and calculate rates without counting pauses."
focus: ["src/splits.js"]
parts:
  - { title: "Record each split", file: src/splits.js, symbol: record }
  - { title: "Compare split times", file: src/splits.js, symbol: difference }
  - { title: "Measure speed", file: src/splits.js, symbol: rates }
readonly: ["preview.js"]
preview: preview.js
needs: ["m24/l2-splits"]
---

Write three functions in `src/splits.js`. The preview supplies the elapsed play time in milliseconds.

### 1. Record each split

`record(tape, before, after, ms, stride = 10)` returns a **new** array. Append one `{ lines, ms }` per positive multiple of `stride` crossed this turn in ascending order. Include the new total if it's a checkpoint. Exclude the previous total. For zero or negative stride, return a copy with no additions.

### 2. Compare split times

`difference(tape, ghost)` takes two lists ordered by distance. Return your time minus the ghost's at the **latest common** line count. No match means `null`. An exact tie means `0`.

### 3. Measure speed

`rates(placed, lines, ms)` returns `{ pps, lpm }` with no rounding. Both are zero if no positive time has elapsed.

## Try it in Play

Set **Split every** to one line in **Setup**. Choose **Near finish** then drop the O. Open **Splits**. The readings at 39 and 40 should be identical.

A real Sprint starts against a 90-second pace. Your first complete run, then only faster ones at the same seed and split spacing, set your local pace. Rehearsals never overwrite it.

## Hints

### The first split is counted twice

For stride 10, divide the old total by 10, round down, then add one before multiplying by 10.

### My old run never reached this point

A missing split isn't the same as a very fast split. Use `find` to get an object before reading its time.

### PPS and lines per minute look tiny

Multiply by milliseconds per second or per minute, then divide by elapsed milliseconds.
