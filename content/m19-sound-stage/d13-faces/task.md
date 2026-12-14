---
title: "Drill: direct the reactions"
kind: forge
workspace: studio
env: node
summary: "Turn the same event into a different expression for each character. Give every reaction a clear ending."
focus: ["src/mood.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m19/l13-faces"]
---

Implement `react(face, note, age)` in `src/mood.js`. Return a mood string. The stage handles drawing. A missing note or a negative age always means `'idle'`.

## Your task

Use the first matching row. At the stated duration or later the mood returns to `'idle'`. An expired match never falls through to a lesser celebration.

| Condition | Mood | Duration |
| --- | --- | ---: |
| `perfect` | `'bliss'` for `'perfect'`, otherwise `'win'` | 1600 |
| `clutch` | `'smug'` for `'counter'`, otherwise `'relief'` | 1300 |
| `broke >= 3` or `lost >= 3` | `'rage'` for `'speed'`, otherwise `'stun'` | 1100 |
| `'master'` and a spin | `'laugh'` | 1000 |
| `'speed'` and `chain >= 6` | `'smug'` | 900 |
| `'wide'` and `combo >= 4` | `'hype'` | 900 |
| `'stacker'` and four rows | `'bliss'` | 900 |
| Any other clear | `'hype'` | 600 |
| Any other landing | `'focus'` | 240 |

To see Speed lose it, set **Start B2B** to 10, choose Speed and drop in **Break**. For a quieter check, try **Free play** and move the scrubber to 240 ms.

## Hints

### A reaction never ends

Write one small helper that can decide `age < duration ? mood : "idle"`. A match should always return the helper’s answer.

### The wrong face celebrates a perfect clear

The character name and the event name can both be “perfect”. The first is a string in `face`. The second is a boolean on `note`.

### Several reactions fit one event

Check the overlapping situations before the specialities, then the two fallback cases. A spin means `note.spin !== "none"`.
