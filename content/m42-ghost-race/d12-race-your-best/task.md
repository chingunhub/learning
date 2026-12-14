---
title: "Drill: race your best"
kind: forge
workspace: replay
env: node
summary: "Keep a personal best for each challenge. Run it beside a live attempt on the same clock and decide who finished first."
focus: ["src/race.js"]
parts:
  - { title: "Choose a verified ghost", file: src/race.js, symbol: bestRun }
  - { title: "Run the other lane", file: src/race.js, symbol: race }
readonly: ["preview.js"]
preview: preview.js
needs: ["m42/l12-race-your-best","m39/l3-playhead","m41/l8-share-a-board","m41/l9-judge-the-finish","m42/l11-prove-the-puzzle"]
---

Keep a personal best for each challenge. Run it beside a live attempt on the same clock and decide who finished first. Work in `src/race.js`.

### 1. Choose a verified ghost

`bestRun(puzzle, saved, attempt)` returns an independent copy of the faster eligible tape, or `null`. Either tape may be missing. Refuse an invalid target. Compare `share` codes to make sure both runs belong to this board, queue and goal. The seed has no effect on a fixed queue.

Use `judge` to verify each finish. A failed attempt cannot become a ghost. Compare **finish frames**, keep the earlier saved run on a tie and preserve both input tapes.

### 2. Run the other lane

`race(ghost)` takes a verified winning tape and returns `at(frame, liveFinish)`. Construct a single `player` and calculate the ghost finish once. A call returns `{ ghost, winner }`, where `ghost` is the working world at the requested integer frame. It must rewind too.

`liveFinish` is the frame on which the live player won, or `null`. Ignore finishes beyond the current frame. Use `null` before either side wins, then `'you'`, `'ghost'` or `'tie'` according to the earliest finish. A later finisher cannot steal the race.

## Try it in play

Choose **Race**, start **T pocket** and try to beat the demonstration. The first input starts the clock. Finish even if the other side wins, then choose **Race best** to run against your own recording. Open **Replay** to take over before the deciding turn.

## Hints

### An old board stole the record

Check the complete code first, including the queue. A matching name or score proves nothing.

### The runner wins before I move

Use a finish only once it is at or behind the playhead. Two absent times give no winner.

### The verdict flips on the last frame

Compare the two finish times, not the latest input. Keep the ghost reader in the closure so frame steps reuse the same stream.
