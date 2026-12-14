---
title: "Drill: wire a menu that works on every shelf"
kind: forge
workspace: modes
env: dom
summary: "Listen once for changing buttons. Accept nested artwork, arrows and Home or End without doing a native button's job twice."
focus: ["src/navigation.js"]
parts:
  - { title: "Find the next game", file: src/navigation.js, symbol: destination }
  - { title: "Handle menu input", file: src/navigation.js, symbol: connect }
readonly: ["preview.js"]
preview: preview.js
needs: ["m38/l24-menu-input"]
---

In `src/navigation.js` implement one helper and one small controller.

### 1. Find the next game

`destination(length, index, key)` returns the new index. ArrowRight and ArrowDown advance, ArrowLeft and ArrowUp go back. Wrap at both ends. Home and End jump to the extremes. Return `null` for an empty list, an index outside the list or any other key.

### 2. Handle menu input

`connect(list, pick)` attaches click and keydown listeners **to the list**. Return a function that removes both listeners.

- A click on or inside an enabled `button[data-mode]` in this list focuses the button and calls `pick(id)` once. Ignore clicks elsewhere.
- For keydown from such a button, find its position among the **current enabled mode buttons** in DOM order. Use `destination`. On a match prevent the default, focus the destination and call `pick` with its ID. Leave other keys alone.
- Selection updates the poster. Play is a separate button. The supplied poster keeps the selected button in place.

Try clicking the small drawing on a mode, switching to Battle and pressing End. The highlighted game should be Battle royale.

## Hints

### The menu changed after setup

Use `list.querySelectorAll('button[data-mode]:enabled')` inside the key handler. Spread the result into an array for `indexOf`.

### Clicking an icon does nothing

Use a shared function to find an enabled button from `event.target`, then check it belongs to the list.

### I cannot select the first game

The index 0 is a real destination. Compare the answer with `null` explicitly.
