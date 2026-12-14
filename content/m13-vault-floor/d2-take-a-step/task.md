---
title: "Drill: walk the floor"
kind: forge
workspace: echo-vault
env: node
summary: "Move on a rectangular board with walls, exits, and keyed doors."
focus: ["src/walk.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m13/l2-take-a-step","m13/l1-read-the-room"]
---

Implement `destination(room, cell, command, open = [])`. The starting cell is valid. Return a cell number and leave the room intact.

1. Translate one of `U R D L` into a unit step. A period means wait. Any other command also returns the starting cell.
2. Reject a step outside the rectangle or into `#`.
3. Enter `A` only when `open` includes `'a'`. Apply the same rule to channel b. Plates, floor, and the exit accept movement.
4. Return the destination on success and the original cell on refusal. A closed door under the actor allows it to step out.

Select **Toggle A** in the preview. Move into A, close it, and walk out. This exercise deals with terrain. Movable crates enter the model in the next step.

## Try it in play

Switch to the open floor. Walk right three times, then once more. A flattened array has a cell 4. Check which input actually takes you there from cell 0.

## Hints

### The player wraps around a wall

Check x and y before flattening. Testing whether the final index exists misses a row crossing.

### Up moves down

The top row is zero. Up subtracts one from y.

### Closing a door traps the actor inside

Read the terrain of the proposed destination when checking power.

### A wait tries to read a missing direction

Handle non-movement commands before unpacking a direction.
