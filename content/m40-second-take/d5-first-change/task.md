---
title: "Drill: find the first changed frame"
kind: forge
workspace: replay
env: node
summary: "Run two games side by side. Report the first field that disagrees, even if both boards later match."
focus: ["src/difference.js"]
parts:
  - { title: "Compare two readers", file: src/difference.js, symbol: firstChange }
readonly: ["preview.js"]
preview: preview.js
needs: ["m40/l5-first-change","m39/l3-playhead","m40/l4-second-take"]
---

Run two games side by side. Report the first field that disagrees, even if both boards later match. Work in `src/difference.js`.

### 1. Compare two readers

`firstChange(from, through, left, right)` takes an inclusive range of nonnegative integer frames. The last two arguments are **functions**. Each returns an observation object when called with a frame. Both objects have the same named fields. Values are strings, numbers, booleans or `null`.

Visit frames in increasing order. Read each side once at the current frame. Compare fields with strict equality in `Object.keys` order from the left. Return the first difference as `{ frame, field, before, after }`. Stop reading immediately. Return `null` if the whole interval agrees, including an empty interval.

The viewer supplies a reader made from `inspect(seek(frame))`. The same function can work in a multiplayer viewer that supplies two board pictures.

## Try it in play

Choose **Compare**, erase a sideways input and jump to **First change**. Change it back. An earlier disagreement can disappear by the end. Scrub the two games to see whether this one does.

## Hints

### My comparison finds a change on every frame

Objects created separately have different identities. Compare each field of the observations.

### I only see the final score

Walk from the start of the requested interval. A difference might last just one frame.

### The reader throws after my answer

Return when you find the first mismatching field. The reader might not have any data beyond that point.
