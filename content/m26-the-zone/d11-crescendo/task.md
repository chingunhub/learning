---
title: "Drill: score a release in rows and notes"
kind: forge
workspace: modes
env: node
summary: "Design a reward curve with a break at twenty. Use its thresholds to build a faster, higher musical phrase without blocking the next input."
focus: ["src/surge.js"]
parts:
  - { title: "Count the release", file: src/surge.js, symbol: surge }
  - { title: "Write a phrase", file: src/surge.js, symbol: flourish }
readonly: ["preview.js"]
preview: preview.js
needs: ["m26/l11-crescendo"]
---

Write `surge(zone)` and `flourish(tier)` in `src/surge.js`. These functions describe a release. They don't modify a game or play a sound.

### 1. Count the release

Return `{ lines, tier, bonus, total }`. Read `lines` from the bank's length. The tier counts thresholds reached from **4, 8, 12, 16, 20, 24**. Zero is a real tier.

Multiply `lines` by `(zone.quarters + 2) / 4` and round down once. Add four for **each** line beyond 19. That's `bonus`. Add the bonus to `zone.power` to get `total`. The score bonus paid by `freeze` is in points and belongs elsewhere.

### 2. Write a phrase

Make `tier + 3` notes. For each zero-based index `i` use:

| Property | Value |
| --- | --- |
| `at` | `i * (80 - 6 * tier)` milliseconds |
| `hz` | `165 * 2 ** (steps[i] / 12)` |
| `ms` | `300 + 45 * tier` |
| `peak` | `0.04 + 0.004 * tier` |
| `type` | `'triangle'` for the first note, `'sine'` thereafter |

Use the supplied intervals. A quiet bank doesn't play a phrase. The caller makes that decision.

## Try it in Play

Compare **Lift the floor** and **Reach 20**. Drop, then press **Release**. Try **Reach 26** too. That move forces a release on its own. Can you see where the last shards came from?

## Hints

### How many milestones did I pass?

Count thresholds with `filter` or a loop. The list is fixed so you can also use division by four with a cap at six.

### The 20th row gives the wrong bonus

The bonus for depth is `4 * Math.max(0, lines - 19)`. Store the already earned attack once.

### The notes play all at once

Build a fresh list. Use the index for onset time and the interval stored at that index for frequency.
