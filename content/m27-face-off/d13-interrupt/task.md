---
title: "Drill: coach a specialist under pressure"
kind: forge
workspace: modes
env: node
summary: "Use a callback to rescue a missed spin, protect a streak or release for room. Keep a bot’s style when the exception doesn’t help."
focus: ["src/tactics.js"]
parts:
  - { title: "Compare alternatives", file: src/tactics.js, symbol: consider }
  - { title: "Prepare a route", file: src/tactics.js, symbol: coach }
readonly: ["preview.js","src/choices.js","src/snapshot.js","src/roster.js","versus.js"]
preview: preview.js
needs: ["m27/l13-interrupt"]
---

In `src/tactics.js` implement the optional second opinion and the public decision function. `src/snapshot.js` shows where the fields come from. `room` counts unoccupied rows above the stack, `bank` counts frozen rows and `active` is a boolean.

### 1. Compare alternatives

`consider(view, style, roots, pick)` gets the specialist's actual offer.

1. Keep an immediate perfect clear. Otherwise take the best perfect offer by `masterValue` with reason `'empty'`.
2. For `'wide'` **outside** a combo, if the recommendation clears nothing, borrow the best full T-spin clearing at least two rows. Use `masterValue` and reason `'borrow'`.
3. A streak is in danger if `chain >= 4` and an ordinary clear would break it, or `combo >= 3` and this placement would clear nothing. With no risk keep the pick.
4. Try an alternative clear. When there's a chain, require `difficult`. Allow at most **one** additional hole and **one** additional row of peak height compared with the pick. Use `masterValue(move, view.chain)`, reason `'protect'`.
5. If there's no safe save, at least one row is banked, and `room <= 5`, return `{ moves: ['release'], reason: 'make room' }`. Otherwise keep the pick.

### 2. Prepare a route

`coach(view, face, settings = {})` calls `choose` with your callback and the existing settings. If there is no plan, return `null` unless you have banked rows. In that case return `{ moves: ['release'], style: face, reason: 'escape' }`.

If inactive with at least six lines of charge, prepend `'activate'` to the plan when charge reaches 18, incoming reaches 4 or room falls to 5 or less. Keep all other fields.

## Try it in Play

Compare **Hidden triple** with the coach disabled. Try **Low ceiling** and inspect the one-command route. Finally try **Opening**. An ordinary safe opening should still reflect the chosen bot.

## Hints

### A better clear gets ignored

Use `bestOf(roots.filter(...), masterValue)`. A successful override returns a copy of the winning offer plus its reason.

### A safe rescue builds too high

The peak comes from `Math.max(...move.stats.heights)`. Compare the alternative with the original pick's resulting peak.

### My intervention is never called

Spread the settings first so your callback is installed last. Make a new input list when you prepend a command.
