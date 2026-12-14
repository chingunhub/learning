---
title: "Drill: finish the studio build"
kind: forge
workspace: studio
env: node
summary: "Manage overlapping effects with a fixed budget, choose one caption and play a complete game without blocking the next input."
focus: ["src/director.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m19/l14-compose"]
---

The final file is `src/director.js`. The stage calls `advance(show, dt, note)` with time in milliseconds. A new landing may arrive with `dt` equal to zero. Calls between landings pass `null` instead of a note.

## Your task

Return a fresh `{ marks, title }`. The input marks are ordered oldest first. Don't edit them or the notes.

1. Add `dt` to the age of each existing `{ note, age }` mark. Retire marks whose new age is **1600 or more**.
2. If a new note arrived, add it at **age 0**. Keep the newest **four** marks.
3. Only marks younger than **950 ms** compete for the title. Choose the highest priority across those marks. A tie goes to the newest. Use the first matching row per mark.

| Priority | When | Exact title |
| ---: | --- | --- |
| 6 | Perfect | `Perfect clear` |
| 5 | Clutch | `Clutch` |
| 4 | Spin | piece letter followed by ` spin`, such as `S spin` |
| 3 | Four rows | `Four lines` |
| 2 | `broke > 0` | `Chain break` |
| 1 | Other clear | `1 line` or `2 lines` and so on |
| 0 | Nothing to announce | the empty string |

**Perfect**, then two quick drops, is the check to come back to. You should still see one celebration while playing the next piece. Open the preview in its own window for a full-size game. Finish with **Free play**.

## Hints

### How do I keep the last four events?

Build new objects with the original `note` and a larger `age`. Filter, optionally append, then `slice(-4)`.

### Which caption deserves the space?

A helper that returns a pair like `[6, "Perfect clear"]` keeps the priority table separate from the time logic.

### An old caption beats a new one

Visit the surviving marks in order. Skip ages of 950 or more. When a priority is at least the best seen so far, replace both the priority and the text.
