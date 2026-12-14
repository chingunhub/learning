---
title: "Drill: score a landing"
kind: forge
workspace: studio
env: node
summary: "Compose a small musical phrase from a landing, keeping the contact sound separate from its reward."
focus: ["src/motif.js"]
parts:
  - { title: "Tune the notes", file: src/motif.js, symbol: pitch }
  - { title: "Score one landing", file: src/motif.js, symbol: score }
readonly: ["preview.js"]
preview: preview.js
needs: ["m19/l11-melody"]
---

Write `pitch` and `score` in `src/motif.js`. Work with data only. Use **Hear last** to audition the last phrase and **Sound** for automatic playback on subsequent landings.

### 1. Tune the notes · `pitch(steps)`

Return `330 * 2 ** (steps / 12)` without rounding.

### 2. Score one landing · `score(note)`

Return a fresh array. Put the contact first on **every** landing. Use `{ at: 0, hz: 110, ms: 70, peak: .06, type: 'triangle' }`.

Then choose just one row below. Keep the order shown. Each entry is a list of semitones for the extra notes.

| First match | Steps |
| --- | --- |
| Perfect | `[0, 4, 7, 12, 16]` |
| `broke > 0` or `lost >= 3` | `[4, 0, -5]` |
| Spin other than `'none'` | `[4, 7, 12]` |
| Four rows | `[0, 7, 12]` |
| Other clear | One value from `SCALE` at `(combo - 1) % 5` |
| No clear | No extra notes |

Let `power` be `pressure` of the **largest** of `combo, chain, broke, lost`. For extra note index `i` starting at 0, use:

- `at` = `24 + i * 64` ms
- `hz` = your `pitch` for that step
- `ms` = `180 + 80 * power`
- `peak` = `.045 + .025 * power`
- `type` = `'sine'`

Every input includes all four counts. A clearing landing has a combo of at least 1. Try **Break** with a chain of 2 and then 32. The loudness and tail should change in the data even before the next drill.

## Hints

### The landing sound is missing

Keep the contact in its own array before asking which extra notes to add.

### Two celebrations play over one another

Use a chain of `if`, `else if` statements so a perfect spin plays just the perfect flourish after the contact.

### I’m mixing up pitch and time

Loop over the steps. The position in the list tells you **when**. The value at that position tells you **which pitch**.
