---
title: "Drill: send a mascot sticker"
kind: forge
workspace: multiplayer
env: node
summary: "Turn the seven bot personalities into a local sticker set. Let the last move suggest a reply and keep the final choice with the player."
focus: ["src/stickers.js"]
parts:
  - { title: "Validate a post", file: src/stickers.js, symbol: body }
  - { title: "Suggest a reaction", file: src/stickers.js, symbol: suggestion }
readonly: ["preview.js","court.js","emotes.js","picker.js"]
preview: preview.js
needs: ["m36/l27-seven-reactions"]
---

Use the supplied `cast` in `src/stickers.js`. Keep its seven IDs. The viewer draws and animates those entries locally.

### 1. Validate a post · `body(packet)`

Return `null` for non-objects, missing packets, arrays or unknown types. For `'text'` call your `tidy` function and return `{ type:'text', text }` only if it succeeds. For `'sticker'` require an exact match for `packet.id` in the cast and return `{ type:'sticker', id }`. Never pass other fields through.

### 2. Suggest a reaction · `suggestion(result)`

Return the first matching ID in this order.

1. `perfect` → `'empty'`.
2. A truthy `spin` other than `'none'` → `'nice'`.
3. `combo >= 4` → `'chain'`.
4. `pps >= 3` → `'fast'`.
5. `winner` → `'gg'`. Otherwise `'close'`.

Suggestions do not submit a message. The player can always choose another, including `'again'`. Use the picker in Chat and check what the other player receives.

## Hints

### Text and stickers get mixed up

Check the tag before looking at any other field. A text packet containing an ID must still pass the normal text check.

### A made-up sticker passes validation

`cast.some(item => item.id === packet.id)` asks whether a known sticker matches. A fresh two-field object can leave everything else behind.

### Every clear looks like a spin

Use a sequence of early returns. A missing spin is different from a real one and the literal string `none` is truthy.
