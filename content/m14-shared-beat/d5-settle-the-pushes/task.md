---
title: "Drill: settle the pushes"
kind: forge
workspace: echo-vault
env: node
summary: "Resolve simultaneous claims on boxes and floor cells without giving the first actor priority."
focus: ["src/resolve.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m14/l5-settle-the-pushes","m13/l3-push-a-crate","m14/l4-wire-the-plates"]
---

Implement `resolve(state, plans)` in `src/resolve.js`. There is one valid proposal per actor, in actor order. Return `{ actors, crates }` with new positions in their original array order.

1. Accept agreeing pushes once. Reject every push on a box with conflicting destinations and every push by different boxes claiming one destination.
2. Move a successful pusher to `plan.to`. A rejected pusher stays at `plan.from`.
3. For a plan with `push: null`, use `plan.to` unless a successful box lands there. Multiple ordinary walkers can finish together.
4. Return fresh positions. Preserve the input state and proposals so the lab can show the same starting board again.

Try all three situations in the push laboratory. In **Together**, both actor addresses should change while the single crate moves only once.

## Try it in play

Choose **Pinch**. Count the origin and destination cells on the two arrows before you press **Resolve beat**. Compare with **Together**, where both players refer to one crate.

## Hints

### Two different values called from

A push is the little `{from, to}` inside a proposal. The outer `from` belongs to the actor.

### Why do these pushes conflict?

Compare the push to every other push. Do they share a source but disagree on the target? Do they share a target but come from different sources?

### The player enters a reserved cell

It helps to know both where each accepted box will go and which landing cells it has reserved. A pair of identical push records describes one physical box.

### Crate numbers change after a move

Map over the original crate array to produce its replacement. Map over the proposals to produce actor positions in the same order.
