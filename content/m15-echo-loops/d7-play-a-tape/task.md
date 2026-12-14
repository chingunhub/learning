---
title: "Drill: replay the tapes"
kind: forge
workspace: echo-vault
env: node
summary: "Replay each echo's inputs against the world it finds on this run."
focus: ["src/replay.js"]
parts:
  - { title: "Read one beat", file: src/replay.js, symbol: commandsAt }
  - { title: "Play the track", file: src/replay.js, symbol: replay }
readonly: ["preview.js"]
preview: preview.js
needs: ["m15/l7-play-a-tape","m14/l6-advance-the-beat"]
---

Implement `commandsAt(tapes, beat, live)` and `replay(room, tapes, track)` in `src/replay.js`.

### 1. Read one beat

`beat` is zero-based. Return one command per sealed tape, then the live command. Use `'.'` for an exhausted tape.

### 2. Play the track

- Build a fresh world with one echo per tape. For each character of the live track, combine that beat's inputs and call `stepWorld`. Return the last world reached.
- Empty tracks give you the starting world. A win stays at its actual finishing tick. Replay must leave the blueprint and tapes usable for a second run.

Compare the two previews with **Change tape**. Advance and retreat through a gate opening and watch where the cursor falls on each echo's row.

## Try it in play

Play the first tape. Pause with the cursor just after the echo stops. Step once and compare both positions. In the second room, watch what the wait in the echo tape buys you.

## Hints

### My echo is a beat behind

On beat index two, read the third character of each tape. Strings support bracket indexing.

### A short tape leaves a gap

Replace a missing character with `"."` and keep that actor in the commands array. Append the live input after all echoes.

### Replaying the same commands looks different

Construct the world with `makeWorld(room, tapes.length)`, then let `stepWorld` implement all movement rules.

### Rewinding keeps a crate in the future

Replaying a shorter live prefix should start from the blueprint again. A previous preview must never leak positions into the next one.
