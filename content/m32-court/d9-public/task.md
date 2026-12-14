---
title: "Drill: publish only what a player can see"
kind: forge
workspace: multiplayer
env: node
summary: "Encode colours with one character per cell and reconstruct the moving piece. Leave future bags and garbage holes on the server."
focus: ["src/snapshot.js"]
parts:
  - { title: "Encode a row", file: src/snapshot.js, symbol: pack }
  - { title: "Rebuild a grid", file: src/snapshot.js, symbol: unpack }
  - { title: "Restore a piece", file: src/snapshot.js, symbol: pose }
  - { title: "Publish the board", file: src/snapshot.js, symbol: picture }
readonly: ["preview.js","court.js"]
preview: preview.js
needs: ["m32/l9-public"]
---

Use the palette supplied in `src/snapshot.js`. The data comes from our server's game.

### 1. Encode a row

`pack(grid)` turns each row into a string. Map empty cells to a dot, pieces to their letters and garbage to `#`.

### 2. Rebuild a grid

`unpack(lines)` returns fresh arrays of colour values, including `null` for air.

### 3. Restore a piece

`pose(data)` returns `null` for a missing piece. Otherwise call `createPiece`, turn its shape clockwise `rotation` times and restore row, column and rotation. Use only the type and these three pose fields.

### 4. Publish the board

`picture(seat)` returns the following independent fields.

| Field | Source |
| --- | --- |
| grid | Packed game grid |
| piece | Just type, row, col and rotation, or null |
| hold, canHold, over, score, lines, combo | Corresponding game fields |
| next, chain | First six queue letters and game.backToBack |
| placed, stats | The seat's placement count and a copy of its totals |
| pending | Only lines and at from each incoming packet |
| zone | charge, quarters, until, power, bonus and a packed bank |

No other fields. Do not retain references to mutable parts of the server. Use the **Seat A** disclosure in the preview to check the actual packet.

## Hints

### The board changes colours in transit

The expressions `letters.get(c)` and `colors[letter]` go in opposite directions. Join the mapped characters for each row separately.

### The remote piece faces the wrong way

`rotateRight` returns a new shape. Assign that shape back before the next iteration. Do not run collision checks to draw an already accepted turn.

### A snapshot contains too much

Object literals make an explicit list of allowed fields. A slice of a queue of strings is independent. For an array of objects, map each object to a new one.
