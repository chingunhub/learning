---
title: "Drill: carry a run between computers"
kind: forge
workspace: replay
env: node
summary: "Turn a recording into portable text. Reject a damaged tape before it reaches the game."
focus: ["src/archive.js"]
parts:
  - { title: "Write a versioned file", file: src/archive.js, symbol: pack }
  - { title: "Read defensively", file: src/archive.js, symbol: unpack }
readonly: ["preview.js"]
preview: preview.js
needs: ["m40/l6-carry-a-run","m39/l1-start-the-tape","m39/l3-playhead"]
---

Turn a recording into portable text. Reject a damaged tape before it reaches the game. Work in `src/archive.js`.

### 1. Write a versioned file

`pack(tape)` returns a JSON string with four keys in this order. Use `version: 1`, the `start`, the total `frames` and `inputs`. Write each event as `[frame, key]`. The example `{"version":1,"start":{"seed":42,"puzzle":null},"frames":8,"inputs":[[2,"R"]]}` includes six quiet frames after the move.

### 2. Read defensively

`unpack(text)` returns `{ start, frames, events }` or `null`. Treat a file as data.

- Accept a string up to 100,000 characters and handle malformed JSON without throwing. Require version 1. Use `validStart` from the supplied rules. Rebuild a clean start with `seed` and `puzzle`. Keep `rounds` only when present. The CPU course uses this optional field for a one-to-twelve-turn match. If a puzzle is present, carry only `goal`, `queue` and `rows`.
- Require integer `frames` from 0 through `LIMIT` inclusive. Require an array of exact pairs. Frame numbers must be positive integers, strictly increasing, no later than the end. Each command must occur in `KEYS`.
- Return the ordinary event objects. Discard extra fields such as a claimed score. The replay engine earns the score again.

## Try it in play

Stop a recording. Open **Tape file**, choose **Save JSON**, then use **Open JSON** to inspect the saved run and **Load tape** to play it again. Try changing the first frame to zero. The rejected edit should leave the last playable run alone. Then open **CPU duel** and compare two views of a recorded match. Switch seats to study a move on either side. Before editing, you can save **Both seats** together. After taking over, save the new ending as its own tape.

## Hints

### A damaged file stops my preview

Read and validate inside a try block. Return `null` in the catch block, including when the parsed value is null.

### Two inputs hide on one frame

Start with `previous = 0` and require a frame strictly above that number on each pass.

### A replay claims a huge score

Construct a fresh result with the named fields only. Never merge a downloaded object into your live game.
