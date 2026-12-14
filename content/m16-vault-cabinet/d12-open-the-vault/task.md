---
title: "Drill: run the campaign"
kind: forge
workspace: echo-vault
env: node
summary: "Unlock rooms, keep the best winning recording, and play through your own puzzle."
focus: ["src/campaign.js"]
parts:
  - { title: "Load past wins", file: src/campaign.js, symbol: createCampaign }
  - { title: "Open a room", file: src/campaign.js, symbol: visit }
  - { title: "Route a command", file: src/campaign.js, symbol: act }
readonly: ["preview.js","cabinet-store.js"]
preview: preview.js
needs: ["m16/l12-open-the-vault","m15/l8-seal-a-loop","m15/l9-branch-in-time","m16/l10-bottle-a-run","m16/l11-design-a-vault"]
---

Implement `createCampaign(levels, saved = {})`, `visit(game, index)`, and `act(game, action)` in `src/campaign.js`. The supplied nonempty level list ends with your verified workshop room.

### 1. Load past wins

Return a game with `levels`, `index: 0`, a fresh `session` for the first room, and `best`. For each supplied saved replay string, use `loadReplay` and keep only wins. Recompute each entry as `{ echoes, beats, text }`.

### 2. Open a room

`visit` opens a fresh session at an in-range integer index if **every earlier room** has a best. Revisiting and restarting keep all best recordings. Ignore an invalid or locked selection.

### 3. Route a command

- `act` routes movement and wait to `recordBeat`, `rewind` to `sealLoop`, `undo` to history, and `restart` to a fresh session in the same room. Preserve the input game.
- When a session wins, prefer fewer echoes, then fewer total input beats across all sealed tapes and the live track. Keep the existing recording on an exact tie. `text` is the replay encoded for that level.

Clear the first two rooms in the preview and revisit Receiving from the room menu. Use **Watch best** and **Return to game**. The supplied interface stores winning recordings locally and unlocks your workshop after Twin Locks.

## Try it in play

Once you have a best, restart and take one step. Choose **Watch best**, scrub to the exit and return. Check the live runner is still on that first step. Reload the preview to test the cabinet.

## Hints

### Restart keeps the old crates

`createSession(parseRoom(level.rows), level)` gives a fresh playable world. The saved record for a level is a replay string under that level’s ID.

### A later win unlocks too many rooms

Inspect every level before the requested index. A saved win from a later room can be valid while an earlier win is missing.

### An action overwrites unrelated progress

Forward each action to the small function that already owns the rule. Editing the active session does not remove a previously earned best.

### Which attempt is the better one?

Add the lengths of all sealed tapes to the live length. Compare echo counts first. Only equal echo counts need a comparison on beats.
