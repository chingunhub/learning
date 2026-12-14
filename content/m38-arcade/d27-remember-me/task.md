---
title: "Drill: keep a usable profile between visits"
kind: forge
workspace: modes
env: node
summary: "Validate a versioned save, preserve independent choices and recover from blocked or broken browser storage."
focus: ["src/preferences.js"]
parts:
  - { title: "Recover a profile", file: src/preferences.js, symbol: recover }
  - { title: "Read a saved copy", file: src/preferences.js, symbol: read }
  - { title: "Save a version", file: src/preferences.js, symbol: write }
readonly: ["preview.js"]
preview: preview.js
needs: ["m38/l27-remember-me"]
---

Use the supplied lists and `fresh(reduced)` in `src/preferences.js`.

### 1. Recover a profile

`recover(data, reduced)` starts with a fresh profile. Accept only objects with `version === 1` and a settings object. Copy each option in `options` only when its value is listed. Accept actual booleans for `sound` and `still`.

For `settings.layout` keep only the known action names in `defaults`. Use the saved layout only if **all** actions have distinct available keys. Otherwise keep a full default layout. Ignore unknown fields and don't share a layout with the input.

### 2. Read a saved copy

`read(storage, key, reduced)` calls `storage()` to get a store, reads `getItem(key)`, parses the text and recovers it. Missing or unreadable saves return fresh settings.

### 3. Save a version

`write(storage, key, settings)` writes the JSON string for `{ version: 1, settings }` to `setItem`. Return `true` on success and `false` if anything throws. Leave other storage keys alone.

Reload Play after changing your controls and guide. If the browser blocks storage the game still has to launch.

## Hints

### An invalid option loads anyway

Keep the named options separate from booleans. `Object.entries(options)` yields pairs of a field and its legal choices.

### A saved keyboard layout is incomplete

Collect every value with `Object.keys(defaults).map(...)`. One missing key gives you `undefined`, which fails `available`.

### Reading storage crashes the game

Read access can fail too. Put `storage()` inside each try block.
