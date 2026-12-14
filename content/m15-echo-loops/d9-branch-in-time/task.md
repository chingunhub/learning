---
title: "Drill: scrub and undo"
kind: forge
workspace: echo-vault
env: node
summary: "Inspect a past beat, undo an input, or reopen the previous recording."
focus: ["src/history.js"]
parts:
  - { title: "Seek to a beat", file: src/history.js, symbol: seek }
  - { title: "Keep the prefix", file: src/history.js, symbol: branchAt }
  - { title: "Undo a command or seal", file: src/history.js, symbol: undo }
readonly: ["preview.js"]
preview: preview.js
needs: ["m15/l9-branch-in-time","m15/l7-play-a-tape","m15/l8-seal-a-loop"]
---

Implement `seek(session, beat)`, `branchAt(session, beat)`, and `undo(session)` in `src/history.js`.

### 1. Seek to a beat

Given an integer beat, clamp it between zero and the live track length. `seek` returns a world reconstructed with the same sealed tapes and the live prefix of that length.

### 2. Keep the prefix

`branchAt` returns a session whose track ends at that beat and whose world matches that prefix. Both reading and branching preserve the original session.

### 3. Undo a command or seal

`undo` removes one live command if possible, including a winning final step. At live beat zero it reopens the newest sealed tape in full and replays it with the remaining tapes. With no history it leaves the session alone.

In Borrowed Time, use **Earlier** and **Later** before pressing **Keep prefix**. Choose **Change room** for Freight Lift. Compare the crate address at beats zero and two, then undo the two live inputs and the seal. Which position belongs to the reopened recording?

## Try it in play

Scrub a few beats into the past. Inspect the full live tape, then click **Keep prefix** and inspect it again. Undo back across the start of this tape. The previous walk should become editable.

## Hints

### Which letters belong before the cursor?

A cursor at beat 3 follows exactly three inputs. `track.slice(0, 3)` already produces that prefix. Clamp negative beats first.

### Moving the slider erases the run

`seek` returns just the reconstructed world. `branchAt` also replaces the session’s live recording so new commands start at the cursor.

### I cannot undo a winning move

An ordinary undo is a branch at one beat before the current end. A terminal live recording can be shortened in the same way.

### What should undo do on beat zero?

Keep every sealed tape except the newest one, use that last string as the live track, and call `replay` on that new pair.
