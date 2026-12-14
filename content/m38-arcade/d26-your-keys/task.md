---
title: "Drill: let players swap keys"
kind: forge
workspace: modes
env: node
summary: "Map keyboard events to named actions. Resolve conflicts with a swap, preserve shortcuts and translate keyup as well as keydown."
focus: ["src/bindings.js"]
parts:
  - { title: "Allow playable keys", file: src/bindings.js, symbol: available }
  - { title: "Swap the bindings", file: src/bindings.js, symbol: assign }
  - { title: "Translate each key", file: src/bindings.js, symbol: translate }
readonly: ["preview.js"]
preview: preview.js
needs: ["m38/l26-your-keys"]
---

Open `src/bindings.js`. `defaults` maps action names to the signals the game understands. The preview lowercases one-character keys for you.

### 1. Allow playable keys

`available(key)` accepts just the four arrow names, a single space and the letters a through z **except** p and r. Reject every other value.

### 2. Swap the bindings

`assign(layout, action, key)` returns the original object for unknown actions, invalid keys and unchanged bindings. For a change return a new object. If another action had that key, give it the old binding of the chosen action. Layouts contain all nine actions. Never modify the input.

### 3. Translate each key

`translate(layout, key)` finds the action owning this physical key, then returns **its default signal**. An unassigned key returns `null`, with two fallbacks from the previous game. An unclaimed x still sends `'x'` and Shift sends `'Shift'`.

Use **Options → Controls**. Assign C to Hard drop. Start Sprint, press C, then press Space to hold. Try changing Left and releasing the new key. A touch on Drop should always drop.

## Hints

### An unknown action slips through

`Object.hasOwn(defaults, action)` rejects names inherited from the prototype.

### Two actions now share one key

Find the other owner in `Object.keys(layout)`. A different key can have no previous owner.

### A rebound key triggers the old move

Translate by looking up an action in the new layout, then looking up that name in `defaults`. Use the fallbacks last.
