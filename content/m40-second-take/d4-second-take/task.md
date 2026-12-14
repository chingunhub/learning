---
title: "Drill: take over the recording"
kind: forge
workspace: replay
env: node
summary: "Cut a second take or change one input while the original run stays playable."
focus: ["src/edit.js"]
parts:
  - { title: "Cut after a frame", file: src/edit.js, symbol: branch }
  - { title: "Change one decision", file: src/edit.js, symbol: replaceKey }
readonly: ["preview.js"]
preview: preview.js
needs: ["m40/l4-second-take","m39/l1-start-the-tape","m39/l3-playhead"]
---

Cut a second take or change one input while the original run stays playable. Work in `src/edit.js`.

### 1. Cut after a frame

`branch(tape, frame)` returns a deep copy ending at the requested frame. Round down and clamp it as in the player. Keep events **up to and including** the cut. Keep the entire start, including a custom puzzle. The next call to `write` belongs on the first new frame after the cut.

### 2. Change one decision

`replaceKey(tape, frame, key)` returns another independent copy. This time preserve the duration and every other event. Remove any event at this frame and insert the replacement in time order. A `null` replacement just removes the event. A quiet frame can receive a new key.

Only integers from 1 through `tape.frames` are editable. For any other frame return an unchanged copy. Never reuse an event object from the parent.

## Try it in play

Click a gold drop mark, step back one and choose **Take over**. Move the piece elsewhere and drop it. Stop, switch to **Original**, and confirm that the old landing is still there. Then try **Erase key** without taking over.

## Hints

### A drop disappears at the cut

You are looking at the world **after** that frame. Keep its event with `<=`.

### My old run changes too

An array slice shares event objects. Copy the tape deeply before editing.

### A key on frame 11 comes before 2

Sort the new list by numeric frame. Compare two events by subtracting one frame number from the other.
