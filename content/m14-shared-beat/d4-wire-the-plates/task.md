---
title: "Drill: power the doors"
kind: forge
workspace: echo-vault
env: node
summary: "Read actors and crates on every plate to find the open channels."
focus: ["src/signals.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m14/l4-wire-the-plates","m13/l1-read-the-room","m13/l3-push-a-crate"]
---

Implement `openChannels(room, state)` in `src/signals.js`. Return an array containing the powered channel letters in `a`, `b` order.

- An occupied cell is any address in `state.actors` or `state.crates`.
- A channel needs at least one matching lowercase plate. Every plate on that channel must be occupied.
- Doors, exits, and ordinary floor do not count as plates. Leave the room and state untouched.

Run **Receiving** to hold a door open with a crate, then try both weight buttons in **Twin plates**.

## Try it in play

Choose **Twin plates** and load the right plate first. Add the left weight, then take the right weight off. Test the same cycle in reverse.

## Hints

### What can weigh a plate down?

A Set of the actor cells and crate cells gives you one membership test for either kind of weight.

### I lose the other plates on this channel

The index of a lowercase letter in `room.tiles` is the cell to test. Keep all matching addresses, including a second plate with the same letter.

### A door opens without a plate

Try tracing a room with an A door and no a plate. An empty list of plates cannot power anything.

### The channel list comes back out of order

Visit the two channel names in display order. Include the name when its plate list is nonempty and every cell in it has a weight.
