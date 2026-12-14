---
title: "Drill: build the mode menu"
kind: forge
workspace: modes
env: dom
summary: "Choose a game by stable ID. Build native buttons from a list and keep the highlighted choice inside the current group."
focus: ["src/directory.js"]
parts:
  - { title: "Filter the shelf", file: src/directory.js, symbol: choices }
  - { title: "Draw the buttons", file: src/directory.js, symbol: render }
readonly: ["preview.js","cabinet.js","poster.js","arcade.css","games.js"]
preview: preview.js
needs: ["m38/l23-pick-a-game"]
---

Complete `src/directory.js`. **Trace** can test the selection logic with a tiny directory. The second function needs a browser, so use **Play** or **Submit** for that part.

### 1. Filter the shelf

`choices(games, group, remembered)` returns `{ rows, selected }`. Keep the records with the given group, in order. Keep a matching remembered ID, otherwise pick the first visible ID or `null`. Don't change the input array or its records.

### 2. Draw the buttons

`render(list, rows, selected)` replaces the contents of the supplied element with one `button` for each row, in order. Give it type `button`, set `data-mode` to the ID and `aria-pressed` to `'true'` only for the selected button and `'false'` for the others. Use the literal title as the button's text. Clear the list even if it's empty.

The preview decorates the buttons with art. Try switching shelves, then launch the highlighted entry. For today the other entries are a layout preview.

## Hints

### The previous selection is on another shelf

Ask `some` about the filtered array. The previous ID can exist on another shelf.

### There are no games here

An optional lookup like `rows[0]?.id ?? null` covers the empty shelf.

### Buttons keep piling up

`map` can return a button for each record. Pass all of them to `list.replaceChildren` in one call.
