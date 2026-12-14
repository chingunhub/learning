---
title: "Drill: build the round report"
kind: forge
workspace: modes
env: node
summary: "Separate facts from derived rates, count spin clears and Zone attacks, and measure a player only while their board is alive."
focus: ["src/report.js"]
parts:
  - { title: "Open one ledger", file: src/report.js, symbol: ledger }
  - { title: "Log a receipt", file: src/report.js, symbol: log }
  - { title: "Report the totals", file: src/report.js, symbol: report }
readonly: ["preview.js","src/results.js","src/results.css"]
preview: preview.js
needs: ["m28/l22-scorecard"]
---

Complete `src/report.js`. Play opens the scoreboard under **Results** and pauses this **local** match for inspection.

### 1. Open one ledger

`ledger()` creates a fresh object with `clears` (four zeros, single through four), `spins` (empty object), `last` (null) and numeric counters `minis, perfect, combo, b2b, releases, deepest, spike` (all zero).

### 2. Log a receipt

`log(book, hit, burst)` mutates that book.

- Track the highest `hit.sent`, including a release with no landing.
- From `hit.note` take the maximum `combo` and `chain` (store as `b2b`), and count perfect clears.
- For positive rows increment the matching clear count. Count mini spin clears in `minis` and full spin clears under keys like `T2` and `L1`.
- Count a release only when `burst` exists, matches `hit.at` and differs by identity from `book.last`. Remember it, increment releases and keep the deepest number of banked lines.

### 3. Report the totals

`report(seat, book, ms)` returns all ledger fields **except** `last`. Copy the arrays and objects. Add `rank, id, time, placed, score, lines` and all four `seat.stats` fields. Use `seat.ended ?? ms` for time. Use `rates` from the sprint drill for PPS and LPM, `apm` for actual sends per minute and `efficiency` for sends per piece. An empty denominator yields zero.

Inspect a board after elimination, let the others continue and check that its rates stay put.

## Hints

### The clear and spin counts disagree

A note with `rows === 4` updates index 3. Full spin keys concatenate the letter and row count. Mini and full clear counters ignore zero-line spins.

### The biggest attack is missing

Look for the biggest send outside the landing branch. `hit.note` may be null on the most powerful attack of the game.

### An old scorecard keeps changing

Destructure `last` away before spreading the remaining counters. A shallow spread alone would still share `clears` and `spins`.
