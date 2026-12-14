---
title: "Drill: seal an echo"
kind: forge
workspace: echo-vault
env: node
summary: "Build a playable loop with a finite beat budget and a limited number of echoes."
focus: ["src/session.js"]
parts:
  - { title: "Record one command", file: src/session.js, symbol: recordBeat }
  - { title: "Seal an echo", file: src/session.js, symbol: sealLoop }
readonly: ["preview.js"]
preview: preview.js
needs: ["m15/l8-seal-a-loop","m14/l6-advance-the-beat","m15/l7-play-a-tape"]
---

In `src/session.js`, read the supplied `createSession(room, { limit, slots })`. You’ll add `recordBeat(session, command)` and `sealLoop(session)`.

A new session holds `room`, `limit`, `slots`, empty `tapes`, an empty-string `track`, and a fresh `world`.

### 1. Record one command

Accept exactly `U R D L .`. Append accepted input, even a blocked step, and advance the world with the current echoes. Ignore unknown input, a full track, or a won world.

### 2. Seal an echo

- Seal a nonempty unsolved track when a slot is free. Append the track to the tapes, reset the live track, and rebuild all actors and crates from the blueprint.
- Preserve the input session. When an action is refused the player's history and positions stay as they were.

Try solving Borrowed Time in the preview with one seal. The on-screen controls also work if the editor has the keyboard focus.

## Try it in play

Seal three left steps in Borrowed Time. Move right until you escape. Restart, seal just two left steps and repeat. Which state changed even before the live runner could enter A?

## Hints

### Where do the beat limits come from?

A fresh session can use `makeWorld(room)` for its world. The budget belongs to the room configuration and stays in the session across rewinds.

### The runner gets ahead of the tape

Use the current track length as the zero-based index into each echo tape. The new live letter is the input for that same beat.

### A bump costs no time

A valid command costs a beat regardless of whether the actor position changed. `isCommand` is provided in `src/vaults.js`.

### New echoes start in the wrong room

Once the current track is appended to the copies of earlier tapes, make a new world with that many echoes. Leave every actor at spawn until the next input.
