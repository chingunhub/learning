---
title: "Drill: put a clock inside a clock"
kind: forge
workspace: modes
env: node
summary: "Build a four-part charge meter and activate it on request. Keep partial progress and give the effect an exact deadline."
focus: ["src/charge.js"]
parts:
  - { title: "Earn charge", file: src/charge.js, symbol: earn }
  - { title: "Spend full quarters", file: src/charge.js, symbol: activate }
  - { title: "Read the clock", file: src/charge.js, symbol: timeLeft }
readonly: ["preview.js","powerPlay.js","src/zoneStarts.js","src/ice.js"]
preview: preview.js
needs: ["m26/l9-quarter"]
---

Complete `src/charge.js`. The supplied `emptyZone(charge = 0)` gives you a fresh meter, an empty bank and no active countdown. A positive `quarters` means the Zone is active, even if the clock just reached zero and release is still pending.

### 1. Earn charge

`earn(zone, rows)` adds rows to the charge, up to 24. Ignore earnings while active.

### 2. Spend full quarters

`activate(zone, ms)` does nothing while active or below six lines. Otherwise spend all complete groups of six. Save their count in `quarters`, leave the remainder in `charge`, and set `until` to this instant plus 5000 ms per group.

### 3. Read the clock

`timeLeft(zone, ms)` gives the remaining milliseconds. Return zero when inactive, exactly at the deadline or later.

Leave the input unchanged. You may return it directly for an ignored action. Preserve all unrelated fields.

## Try it in Play

In **One short**, press **V**. Drop and try again. The button now reads **Release**. Advance with **+1 second**, then let the clock expire. **One quarter** and **Full charge** give you other positions to test.

There's no bank in this drill yet. The frozen controls are the experiment.

## Hints

### Almost enough for another quarter

For 17 lines, `Math.floor(17 / 6)` gives two complete quarters.

### Spare charge goes missing

Subtract the number of lines actually spent. Another way to get the change is `charge % 6`.

### The timer disagrees with the game clock

Use `{ ...zone, ... }` with the changed properties last. Compare the saved deadline with the supplied clock, never with `Date.now()`.
