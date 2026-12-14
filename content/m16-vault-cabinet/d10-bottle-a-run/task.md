---
title: "Drill: restore a replay"
kind: forge
workspace: echo-vault
env: node
summary: "Round-trip a run through a versioned text format and replay it under the room's rules."
focus: ["src/codec.js"]
parts:
  - { title: "Encode a recording", file: src/codec.js, symbol: encodeReplay }
  - { title: "Validate and replay", file: src/codec.js, symbol: loadReplay }
readonly: ["preview.js"]
preview: preview.js
needs: ["m16/l10-bottle-a-run","m15/l7-play-a-tape","m15/l8-seal-a-loop"]
---

Implement `encodeReplay(levelId, session)` and `loadReplay(level, text)` in `src/codec.js`.

### 1. Encode a recording

Encode exactly `v: 1`, `level`, `tapes`, and `track` as a JSON string.

### 2. Validate and replay

Return a rebuilt session on a valid load, or `null` on a refused load.

Check the version, room ID, tape array, slot count, string lengths, and command alphabet. Refuse empty sealed tapes, malformed JSON, and an unplayable room blueprint. Ignore extra fields and derive the world from the inputs. Both unfinished and winning live tracks can be restored.

Rebuild the session one tape at a time with your normal rules. A winning tape cannot be sealed. A live track cannot contain letters after its winning beat. Accepted text must produce the same positions, history, and clock as pressing its buttons.

Use **Export text** and **Load text** to round-trip a run. Try editing `v` and make sure the existing game is still playable after the refused import.

## Try it in play

Export your walk. Use **Try bad input** and **Load text**. Check that your runner stayed put. Repair the unknown command and try loading again.

## Hints

### Broken saves crash the game

Handle a parsing error locally and inspect the result before accessing its fields. Look up the level rules on the supplied level object.

### Can a track be empty?

Both live and sealed strings use `isCommand` and the per-track budget. Only sealed strings must be nonempty.

### How do the sealed walks depend on each other?

Start a new session. For each sealed tape, record its letters against the earlier echoes, check the win flag, and then seal it.

### Extra letters after the exit still pass

Replay the live letters last. If the controls froze early, the reconstructed live track is shorter than the file claims.
