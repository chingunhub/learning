---
title: "Drill: decode the blueprint"
kind: forge
workspace: echo-vault
env: node
summary: "Separate permanent terrain from the objects that move."
focus: ["src/room.js"]
readonly: ["preview.js","vault-stage.js","vault-stage.css","src/vaults.js"]
preview: preview.js
needs: ["m13/l1-read-the-room"]
---

Implement `parseRoom(rows)` in `src/room.js`. Accept a nonempty array of equal-width, nonempty strings. Use this alphabet exactly.

| Symbol | Terrain | What else to record |
| --- | --- | --- |
| `#`, `.` | Wall, floor | Nothing |
| `@`, `$` | Floor | Spawn cell, crate cell |
| `E` | Exit | Exit cell |
| `a`, `b` | Pressure plate | The lowercase tile remains |
| `A`, `B` | Door | The uppercase tile remains |

Return `{ width, height, tiles, spawn, exit, crates }`. Both `tiles` and `crates` are flat arrays in reading order. Use one numbered cell per character. Require exactly one spawn and one exit. Return `null` for malformed input. Each call must allocate fresh arrays.

For `['@.$', 'A.E']`, the spawn is cell 0, the crate starts at 2, the exit is 5, and the underlying tiles spell `'...A.E'`. **Next blueprint** changes the drawing while keeping your decoder.

## Try it in play

Point at the spawn in Receiving, then switch blueprints. Check that the formula above the board gives the spawn number in your status line. Why does the crate still have an address when its terrain is a dot?

## Hints

### My first room has no spawn

A spawn at cell zero is valid. Use `null` for missing and compare explicitly.

### The tiles move when the crate moves

Replace `$` with a floor tile when decoding and collect its address in a separate array.

### The finicky inputs crash

Check the outer array and first string before reading a width. Check every row against it.

### One room changes another

Allocate the terrain and crate arrays inside the function on every call.
